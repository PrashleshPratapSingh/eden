"use strict";
self.window=self;
importScripts("policy.js","orchard.js","survival.js","society.js","research.js");
const weights=self.edenModel.weights;
const rows=fit(weights,501,24);
postMessage({type:"model",rows,check:validate(rows,fit(weights,801,6))});
onmessage=({data})=>postMessage({type:"study",change:data,trials:study(weights,data)});

