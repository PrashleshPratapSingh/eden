# EDEN | A living world of artificial societies

[Open EDEN](https://prashleshpratapsingh.github.io/eden/) · [Run a paired study](https://prashleshpratapsingh.github.io/eden/#research) · [Methods](ARCHITECTURE.md)

What helps a small society survive? Follow eight founders, copy the entire world, change one rule and watch the populations diverge.

## v1.0 · Quick tour

1. Enter the orchard. Select an individual to see its genealogy, inventory and most familiar partners.
2. Open **Signals** to watch a two-symbol code develop, then **Market** to inspect barter and meals.
3. Fork at any turn. Disable barter, shared caches or memory, impose a drought, exhaust soil or choose the no-change check.
4. Use the research assistant to forecast the original population, test a suggested hypothesis over 12 matched pairs and export the differences as CSV.

| Milestone | What runs in your browser |
| --- | --- |
| v0.5 | Partner memory, trust scores and a recent encounter log |
| v0.6 | Cooperative searches with learned signals and a shared code |
| v0.7 | Inherited occupations, goods, fixed barter and meal preparation |
| v0.8 | Independent snapshots, interventions, side-by-side replay and population curves |
| v0.9 | Nearest-neighbor forecasts, model validation and repeatable paired studies |
| v1.0 | Illustrated observatory integrating those features with the earlier experiments |

### Reproduce locally

Download the repository and run the following from its root. Visit http://127.0.0.1:8765/ in a modern browser. The site is static. Its research worker runs on your computer. No API key or GPU is needed to explore.

~~~sh
python -m http.server 8765 --bind 127.0.0.1
~~~

Run the test suite with Node 22+ and Python 3.12 after installing requirements.txt.

~~~sh
node --test orchard.test.js survival.test.js society.test.js
python -m unittest
~~~

### A result to try yourself

At turn 180 the original worlds averaged 23.50 living creatures. Disabling barter at turn 60 yielded 19.08 across the same 12 seeds. The effect includes the extra energy designed into meal preparation. These are simulated outcomes. The agents learn signals, while partner matching, barter and reproduction follow explicit rules. See [the architecture](ARCHITECTURE.md) for assumptions.

## v0.4 | Survival and inheritance

[Open the survival lab](https://prashleshpratapsingh.github.io/eden/survival.html) or open survival.html locally alongside policy.js, orchard.js and survival.js.

Can a population survive seasonal scarcity? Watch eight founders pass mutated neural weights, size and lifespan to their offspring. Select a creature, inspect its relatives and compare population history with different soil rules. At 16x playback, a year takes about six seconds.

For a controlled comparison restart seed 1 with renewable soil and compare both runs at turn 800. Leave drought off, then try imposing it at the same turn while paused. The model has no immigration or spontaneous births. Exhaustible soil guarantees eventual extinction.

Run `node --test orchard.test.js survival.test.js` to check both worlds. GPU training remains in study 03. This browser experiment evolves individual copies of that policy through differential reproduction.

## v0.3 · Can kindness evolve?

[Download the project](https://github.com/PrashleshPratapSingh/eden/archive/refs/heads/main.zip), extract it and open **sharing.html**. Keep orchard.js and policy.js beside it. Choose **Replay learning** to watch eight agents change across 61 saved checkpoints. No GPU is needed to explore.

The agents choose moves, waiting or giving a neighbor five energy. Each agent scores on its own fruit and energy. There is no automatic sharing and no cooperation bonus. They use one shared neural policy trained by evolution strategies.

| Mean per agent over 96 turns | Generation 0 | Generation 300 |
| --- | ---: | ---: |
| Fruit | 4.3503 | 12.0370 |
| Gifts | 0.9917 | 0.0142 |
| Fitness | 8.7856 | 19.8943 |

One training seed, 1,024 fixed evaluation worlds. Lower gift counts could also reflect fewer eligible encounters. The browser runs a fresh simulation with the selected policy. Manual fruit planting only affects that simulation.

### Train live on Windows

Tested on Windows with Python 3.12, NumPy 2.5.3 and an NVIDIA RTX 3050 Laptop GPU with a CUDA 12.8 compatible driver. From the repository root in an activated virtual environment run

~~~sh
python -m pip install -r requirements.txt nvidia-cuda-nvrtc-cu12==12.8.93
python -m http.server 8765 --bind 127.0.0.1
~~~

Open [the local orchard](http://127.0.0.1:8765/sharing.html) and select **Follow latest**. From a second terminal with the same environment run

~~~sh
python train.py --seed 7 --worlds 2048 --generations 300 --delay 0.65
~~~

Training replaces policy.js every five generations. Save a copy first to retain an earlier run. Delay is in seconds between updates. Set it to zero for throughput. Only the localhost viewer polls the file. Public and offline copies use the saved checkpoints. Pause and speed controls affect playback only.

Run **node --test orchard.test.js** with Node 22+ to check the simulator and sampled GPU agreement. See [the methods](ARCHITECTURE.md) for details. The [rule-based v0.2 baseline](https://github.com/PrashleshPratapSingh/eden/tree/4a3967c) is preserved in Git history.

## Earlier study · Learned communication

Two agents learn to find fruit together. After training, every pair succeeds at every location. Swap one agent for an equally successful stranger and performance falls to chance. What did the partners learn that the strangers missed?

## Experiment 01 · Grove signals

A scout sees which of four groves has fruit. It sends one of four symbols. A forager sees only the symbol and chooses a grove. Both get one point for a correct choice. The symbols start without assigned meanings.

~~~mermaid
flowchart LR
    G[Hidden grove] --> S[Scout]
    S -->|One symbol| F[Forager]
    F -->|Chosen grove| H{Match?}
    G --> H
    H -->|Shared payoff| S
    H -->|Shared payoff| F
~~~

### What happened

Across **32 independent training runs** of 8,000 rounds each, the agents learned reliable local codes.

| Evaluation | Success | What changes |
| --- | ---: | --- |
| Original partners | **100%** | Keep both learned policies |
| Unfamiliar partners | **25.2%** | Test all 992 ordered pair swaps |
| Randomized signal | **25.0%** | Average over every possible delivered symbol |

Each evaluation covers all four locations with exploration disabled. Swaps reuse agents, so the 992 comparisons are dependent. The randomized score is exactly one in four by construction.

**What emerged?** The symbol meanings. We supplied the roles, the channel and a common goal. These results establish coordination on a small, familiar task. They leave open whether agents would choose to help at a personal cost or develop a language that generalizes to new situations.

## Run locally

For the fastest demo, download the [project ZIP](https://github.com/PrashleshPratapSingh/eden/archive/refs/heads/main.zip), extract it and open **lab.html** in a browser. No server, GPU or API key is needed.

Keep the scout at seed 0 and change only the forager. Look for a pair that agrees on one symbol and disagrees on the other three. Then reunite the original partners.

### Reproduce the experiment

Tested with Python 3.12 and NumPy 2.5.3. In an activated virtual environment run

~~~sh
git clone https://github.com/PrashleshPratapSingh/eden.git
cd eden
python -m pip install -r requirements.txt
python -m unittest -v
python eden.py
~~~

The final command prints the scores and replaces the two generated files, results.json and lab.html. Run it from the repository root.

| File | Purpose |
| --- | --- |
| [eden.py](eden.py) | Training, evaluation and report generation |
| [test_eden.py](test_eden.py) | Known codes, repeatability and learning checks |
| [template.html](template.html) | Editable interface for the offline viewer |
| [lab.html](lab.html) | Standalone viewer with embedded policies |
| [results.json](results.json) | Frozen policies and scores by seed |

## Next experiment · The cost of speaking

Give eight agents the same abilities in an orchard. Each can stay silent. Messages consume energy and only the agent that eats receives food. Will repeated encounters make sharing information worthwhile?

The [system design](ARCHITECTURE.md) describes how to fork a world, intervene on communication and measure the difference. The orchard is live. GPU training is implemented. Costly messages remain a proposed extension.
