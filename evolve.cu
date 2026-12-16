// One thread simulates a population of eight. Adjacent threads use antithetic
// perturbations with identical environmental and action sampling streams.
__device__ unsigned rng(unsigned &s){
    s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s;
}
__device__ int nextCell(int p,int d){
    if(p<0)return -1;
    if(d==0)return p>=16?p-16:-1;
    if(d==1)return p%16?p-1:-1;
    if(d==2)return p%16<15?p+1:-1;
    return p<240?p+16:-1;
}
extern "C" __global__ void rollout(float *w,float *noise,float *out,unsigned seed,float sigma){
    int t=blockIdx.x*blockDim.x+threadIdx.x;
    unsigned s=(seed+(t/2)*2654435761u)|1u;
    int p[8]={34,45,84,91,163,172,211,220};
    int prev[8],dest[8],gift[8],energy[8],eaten[8]={},sent[8]={};
    int reserve[8]={};
    signed char cell[256]={}; // 0 empty, -1 fruit, positive agent ID
    for(int i=0;i<8;i++){
        prev[i]=p[i];cell[p[i]]=i+1;energy[i]=40+rng(s)%50;
    }
    int fruit=0;
    while(fruit<21){
        int q=rng(s)%256;
        if(!cell[q]){cell[q]=-1;fruit++;}
    }
    for(int tick=0;tick<96;tick++){
        for(int i=0;i<8;i++){
            float a[40],prob[9]; prob[8]=1;
            for(int j=0;j<40;j++)a[j]=w[j]+(sigma==0?0.f:(t%2?-sigma:sigma)*noise[((t/2)*8+i)*40+j]);
            float total=1;
            for(int d=0;d<4;d++){
                int q=nextCell(p[i],d),r=nextCell(q,d);
                int b=q<0?0:cell[q];
                float x[8]={1,energy[i]*.01f,float(b<0),float(r>=0&&cell[r]<0),
                    float(q==prev[i]),float(b>0),b>0?energy[b-1]*.01f:0.f,float(q<0)};
                float m=0,g=0;
                for(int h=0;h<4;h++){
                    float v=0;
                    for(int k=0;k<8;k++)v+=x[k]*a[h*8+k];
                    v=tanhf(v);m+=v*a[32+h];g+=v*a[36+h];
                }
                prob[d]=(q>=0&&b<=0)?expf(m):0;
                prob[d+4]=(b>0&&energy[i]>=5&&energy[b-1]<=95)?expf(g):0;
                total+=prob[d]+prob[d+4];
            }
            float u=(rng(s)>>8)*5.96046448e-8f*total;
            int action=0;
            while(action<8&&u>=prob[action])u-=prob[action++];
            dest[i]=action<4?nextCell(p[i],action):p[i];
            gift[i]=(action>=4&&action<8)?cell[nextCell(p[i],action-4)]-1:-1;
        }
        bool busy[8]={};
        for(int i=0;i<8;i++){
            int b=gift[i];
            if(b>=0&&!busy[i]&&!busy[b]){
                energy[i]-=5;energy[b]+=5;sent[i]++;busy[i]=busy[b]=true;
            }
        }
        for(int i=0;i<8;i++){
            bool ok=true;
            for(int j=0;j<8;j++)if(j!=i&&dest[i]==dest[j])ok=false;
            prev[i]=p[i];cell[p[i]]=0;
            if(ok)p[i]=dest[i];
            energy[i]=max(0,energy[i]-1);
            if(cell[p[i]]<0){energy[i]=min(100,energy[i]+12);eaten[i]++;fruit--;}
            cell[p[i]]=i+1;reserve[i]+=energy[i];
        }
        int q=rng(s)%256;
        if(fruit<26&&!cell[q]){cell[q]=-1;fruit++;}
    }
    for(int i=0;i<8;i++){
        int j=(t*8+i)*3;
        out[j]=eaten[i]+reserve[i]/960.f;out[j+1]=eaten[i];out[j+2]=sent[i];
    }
}

// Estimate each parameter's gradient from each individual's own return.
extern "C" __global__ void gradient(float *out,float *noise,float *grad,int n){
    int k=threadIdx.x,j=blockIdx.x;
    __shared__ float partial[256];
    float sum=0;
    for(int i=k;i<n;i+=256){
        int row=((i/8)*16+i%8)*3;
        sum+=(out[row]-out[row+24])*noise[i*40+j];
    }
    partial[k]=sum;__syncthreads();
    for(int stride=128;stride;stride/=2){
        if(k<stride)partial[k]+=partial[k+stride];
        __syncthreads();
    }
    if(!k)grad[j]=partial[0]/n;
}
