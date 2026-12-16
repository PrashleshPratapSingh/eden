# EDEN system architecture

[Project overview](README.md) / Architecture

## v1.0 · Civilization laboratory

~~~mermaid
flowchart LR
  Policy[GPU checkpoint] --> Habitat[Seasonal life cycle]
  Habitat --> Original[Society]
  Original --> Snapshot[Structured clone]
  Snapshot --> Variant[Intervention]
  Original --> View[Live maps and comparison]
  Variant --> View
  Original --> Features[Current observation]
  Worker[Independent worker worlds] --> Model[Seven-neighbor model]
  Features --> Model
  Model --> Forecast[40-turn forecast]
  Worker --> Pairs[12 paired trials and CSV]
~~~

[Society](society.js) extends Habitat. [The interface](lab.js) renders a seeded world with local, in-memory state. Restarting discards that run. The GPU-trained movement policy is inherited and mutated. The social layer adds separate learning and rules.

### v0.5 · Memory

Every third turn, before movement, agents form disjoint pairs within Manhattan distance two. Prefer the highest trust partner with ID tie-breaking. Trust starts at 0.5 and moves 25% toward 1 after a helpful encounter or 0 otherwise. Each individual keeps six recent notes and per-partner aggregates. The memory intervention disables updates and trust ranking. Partner scores are not a neural model of human trust.

### v0.6 · Signaling

A scout observes one of two hidden caches and emits a symbol. A receiver sees only the symbol. Separate population-wide tables start at zero, explore with probability 0.1, break ties randomly and move 22% toward the shared binary outcome. A hit gives each 2 energy capped at 100. A miss costs up to 0.5. This contact task is mandatory when enabled. Turning it off removes the entire resource opportunity. It does not isolate the value of signaling alone.

### v0.7 · Barter

Founder ID parity assigns grain or herb specialization. Founders start with two units, children with none. Harvesting yields a specialty unit in addition to ordinary food. Complementary partners with at least two of their own product swap one unit each. One matched pair becomes six energy if capacity permits. Skills are inherited and exchange rates fixed.

### v0.8 · Forks

Structured cloning preserves internal references and isolates the copy, including its neural weights, memory, goods, seed and seasonal state. Growth uses common calendar-indexed draws with seasonal rates 2.1, 1.3, 0.95 and 0.4. Other random draws can diverge as behavior changes. Drought blocks 60 turns of growth. Soil starts renewable. Limited soil retires tiles when a new harvest brings the lifetime total to four or more. The no-change intervention tests deterministic replay.

### v0.9 · Research assistant

[Worker](scientist.js) and [analysis](research.js) fit a seven-neighbor regressor using seed 501 through 524. Every 40 turns for the first 400 turns, record normalized population, fruit, average energy, season, remaining founder count, average trade count and season phase. Predict population 40 turns later by mean of nearest neighbors in Euclidean distance. On seeds 801 through 806 the mean absolute error was 1.64 versus 4.22 for persistence, across 60 correlated snapshots. Later states can fall outside the training distribution.

Rule-based prompts use current food, searches and meals. The assistant tests a selected intervention at turn 60 on seeds 101 through 112 and reports population differences at turn 180. Trials run separately from live worlds. The dashboard reports descriptive comparisons, not significance tests. A local fallback runs on the main thread without worker support.

## v0.4 | Survival

[Habitat](survival.js) extends the orchard with stable lineage IDs separate from ephemeral action indices. The 300-generation checkpoint seeds eight individuals. Each founder and child receives independent uniform mutations of up to 0.12 per weight, clipped to [-3, 3]. No gradient updates occur during life.

Each turn resolves the original policy actions, applies energy costs and harvests, attempts seasonal regrowth, removes the dead and then allows surviving adults to bud. Death is assessed after eating. Body size s ranges from 0.6 to 1.5 and lifespan L from 125 to 275. An apple adds 8 + 5s. A turn costs 0.55 + 0.42s squared + 0.001(L - 125), where only s is squared. Children vary by up to 0.08 in size and 12 turns of lifespan. At least 32 turns after birth or the previous birth, parents with 84 energy can spend 44 to create a child with 38 in a free adjacent cell. Population cap 48.

Each 80-turn season offers 2.6, 1.8, 1.25 or 0.55 expected random planting attempts per turn respectively, capped at 38 fruit. Occupied and resting cells reject planting. Tiles rest for 30 turns after harvest. Limited soil retires after four harvests. The optional drought suppresses 60 growth phases.

[Viewer](survival.html) keeps birth links and population history in tab memory. Restarting discards the archive. Seeded repeats require identical interventions. Interventions alter later random draws, so a paired seed does not isolate all sources of variation. Trait changes can reflect chance as well as selection.

## v0.3 · Learning to forage

~~~mermaid
flowchart LR
    W[Shared policy] --> P[Opposite perturbations]
    P --> R[CUDA orchard rollouts]
    R --> G[Individual fitness differences]
    G --> A[CUDA gradient reduction]
    A --> B[Adam update on CPU]
    B --> W
    W --> E[Fixed evaluation worlds]
    E --> J[policy.js]
    J --> V[Browser simulation and replay]
~~~

**Policy.** For each cardinal direction the same four tanh units read bias, own energy, fruit one and two cells away, previous cell, neighbor presence, neighbor energy and wall. Two linear heads score moving and giving. A zero logit represents waiting. Mask unavailable choices and sample the softmax across nine actions. The network has 40 parameters and no personal identity or long-term memory.

**World.** Each 16 by 16 orchard starts with eight agents and 21 fruit. Decide simultaneously. Transfer five units only on a sampled gift to an adjacent eligible partner with capacity. Resolve conflicts in ID order with one transfer per participant. Reject contested moves and moves into occupied cells. Every turn costs one energy, then eating adds twelve up to 100. Energy bottoms out at zero without death. Attempt one random regrowth per turn below 26 fruit.

**Learning.** [train.py](train.py) invokes the NVIDIA driver and runtime compiler directly on Windows. [evolve.cu](evolve.cu) simulates 1,024 pairs of worlds per generation. Each pair uses the same randomness with opposite Gaussian perturbations of scale 0.18, independent across individuals. For each agent subtract its minus-world fitness from its plus-world fitness, multiply by its noise vector and average on GPU. CPU Adam performs ascent with step 0.035 and parameter clipping to ±2. Fitness equals fruit eaten plus mean energy divided by ten over 96 steps. No team score enters the update. Shared weights and simultaneous perturbations limit conclusions about independent learning.

**Presentation.** Every five updates, evaluate the unperturbed policy on the same seeds. Each antithetic pair is identical here and counts as one world. The snapshot stores scores, device and weights. Browser JavaScript samples the same policy with double precision, so trajectories may diverge from CUDA. Tests compare aggregate rates. The viewer runs continuously beyond the training horizon. Replay switches checkpoints every 1.25 seconds. The slider resets the world for comparisons.

## v0.2 · Historical browser simulation

~~~mermaid
flowchart LR
    Seed[Seed and plantings] --> World[Orchard state]
    World --> Plan[Local decisions]
    Plan --> Resolve[Simultaneous movement]
    Resolve --> Harvest[Harvest and energy costs]
    Harvest --> Gifts[Pairwise transfers]
    Gifts --> Growth[Regrowth]
    Growth --> World
    World --> Canvas[Canvas and event log]
~~~

[orchard.js](orchard.js) owns the seeded random stream and tick logic. [index.html](index.html) interpolates between the last two cells at 480 ms per tick at normal speed. Rendering consumes no simulation randomness. The browser runs without a backend.

Agents pursue the nearest visible fruit by Manhattan distance or prefer unvisited neighbors. Occupied cells are unavailable. Contested moves fail for all participants, who try a random legal detour next tick. Yields count individual rejected moves. Movement costs 1.4 energy and staying costs 0.4. Eating restores 19 up to 100. Adjacent agents differing by at least 10 transfer 5 from richer to poorer once per agent per tick in stable ID order. Energy is a tracked reserve, with no death at zero. One random growth attempt follows when fewer than 26 fruit remain. Manual planting can exceed that threshold.

[Tests](orchard.test.js) cover seeded replay, bounded movement, collision resolution, food exclusion, local visibility and energy transfers. The later GPU design below remains a proposal.

## 01 · Running today

The experiment runs in one Python process. The browser reads a snapshot of the learned policies, so changing partners never retrains a model.

~~~mermaid
flowchart TD
    A[Seeds 0 through 31] --> B[train]
    B --> C[32 frozen policy pairs]
    C --> D[experiment and score]
    D --> E[results.json]
    D --> F[Embed results in template]
    T[template.html] --> F
    F --> L[lab.html]
    L --> V[Offline partner comparison]
~~~

### Learning and evaluation

Each learner owns a 4 by 4 value table initialized to zero. The scout indexes by grove and symbol. The forager indexes by symbol and destination. Both choose randomly with probability epsilon, which falls linearly from 1 to a floor of 0.04. Small random perturbations break ties during training.

After each round the selected entry moves 8% of the way toward the binary payoff. Each round ends immediately, so there is no future reward term. The agents exchange only a symbol. Each receives the same outcome.

Training returns the highest-valued action for each input. For grove g, the evaluator checks whether seeker[scout[g]] equals g. It averages this indicator over four groves. The stranger score replaces the seeker with each of the other 31 seekers. The scrambled score adds offsets 0 through 3 modulo four to each sent symbol and averages the four outcomes.

### Saved data contract

One JSON object per seed. Array indices and actions are zero-based. The viewer labels groves 1 through 4.

| Field | Type | Meaning |
| --- | --- | --- |
| seed | integer | Independent training run |
| scout | four integers | Grove to signal |
| seeker | four integers | Signal to destination |
| paired | fraction | Accuracy with training partner |
| stranger | fraction | Mean accuracy with other partners |
| scrambled | fraction | Accuracy under uniform signal replacement |

The viewer assumes contiguous ordered seeds. It embeds locally generated numeric data. The snapshot omits the value tables and training history, so reproducing learning requires rerunning training.

## Proposed follow-up · Recurrent communication

**Design target** — 32 parallel 16 × 16 orchards with eight agents each. Start smaller for correctness checks. Profile GPU memory and steps per second before increasing the batch size.

~~~mermaid
flowchart TB
    Config[Run configuration and seeds] --> World
    subgraph Simulation
        World[World state] --> Obs[Local observation builder]
        Resolve[Simultaneous action resolver] --> World
        Resolve --> Pay[Individual energy changes]
    end
    subgraph Learning
        Obs --> Policy[Recurrent actor]
        Memory[Per-agent memory] --> Policy
        Policy --> Memory
        Policy -->|Move and signal| Resolve
        Policy --> Buffer[Rollout buffer]
        Pay --> Buffer
        Buffer --> PPO[PPO learner and critic]
        PPO -->|Updated weights| Policy
    end
    World --> Snapshot[Evaluation checkpoint]
    Policy --> Snapshot
    Memory --> Snapshot
    Snapshot --> Fork[Matched intervention runs]
    Fork --> Report[Metrics and replay viewer]
~~~

### Boundaries and timing

1. **World** owns positions, energy, renewable food, recent messages and the step counter. Separate random streams handle map generation, growth, action sampling and tie-breaking.
2. **Observation builder** exposes a 5 × 5 local view, own energy and nearby signals from the previous step. Mask distant agents and hidden fruit. The actor never receives the full map.
3. **Actor** uses a small convolutional encoder and a GRU. Share weights initially, with separate hidden state per agent. Produce a move or wait action and a symbol or silence. Reset memory at episode boundaries.
4. **Resolver** computes all movement proposals from the same snapshot. Reject contested destinations and moves into occupied cells. Apply movement and transmission costs, award fruit to the occupant, then regrow food. Deliver messages on the next step to prevent same-step feedback.
5. **Trainer** records observations, recurrent state, actions, log probabilities, values, individual rewards and terminal masks. Update with contiguous recurrent sequences. Keep evaluation weights frozen.
6. **Recorder** stores the configuration, code revision, seeds, model weights and evaluation snapshots. Save sampled replays separately from training batches so visualization cannot slow the training loop.

### The decisive test

Fork the same evaluation snapshot, including agent memories and random generator states. Precompute environmental randomness by time and cell so divergent actions do not shift the weather sequence.

| Branch | Intervention | Question |
| --- | --- | --- |
| Normal | Deliver messages unchanged | How well does the population forage? |
| Shuffled | Permute non-silent symbols among recipients while preserving costs and delivery times | Does message content matter? |
| Muted | Hide all incoming messages while retaining sender costs | Does receiving any signal matter? |
| Silent baseline | Train separate agents without communication or messaging costs | Is communication worth its cost? |

Measure food per agent, energy spent signalling, survival time and sender returns over the next 20 steps. Compare paired differences by independent training seed on held-out maps. Report uncertainty across seeds. Silence, a null result or worse performance are valid outcomes.

### What would count as emergence?

- **Specialization** requires persistent differences in behaviour after randomizing starting positions and resource access.
- **Reciprocity** requires preferential help after receiving help. Randomize partner identity and compare independently trained policies to control for shared weights.
- **Cultural transmission** requires a convention to persist across gradual replacement by inexperienced learners. Compare against simultaneous replacement with no experienced partners.

### Implementation order

First test deterministic replay, collision symmetry, energy accounting and observation masking. Then benchmark random and greedy policies. Train a silent recurrent baseline before adding messages. Add branching replay before interpreting any apparent social behaviour. Defer evolutionary selection and learned world models until these controls work.
