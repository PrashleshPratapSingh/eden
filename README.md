# EDEN

**An artificial life lab for studying foraging, cooperation and communication.**

[First experiment](#experiment-01--grove-signals) · [Run locally](#run-locally) · [System architecture](ARCHITECTURE.md) · [Raw results](results.json)

## v0.2 · Live orchard

[Download EDEN](https://github.com/PrashleshPratapSingh/eden/archive/refs/heads/main.zip), extract the folder and open **index.html**. Keep **orchard.js** beside it. Eight foragers explore a renewable 16 × 16 orchard in real time. No build, server or Python environment required.

- Click a forager to see its 5 × 5 field of view and recent path. Click empty ground to add fruit.
- Watch the gold harvest rings, coral collision rings and mint energy transfers. Field notes identify partners.
- Pause and step one tick at a time, change speed from 0.5× to 4× or restart the same seed. Reproduce a run by repeating any plantings on the same ticks.
- Run `node --test orchard.test.js` with Node 22+ to test the simulation.

This release uses rule-based behavior to establish a reproducible baseline. The agents below learn a signaling code in a separate experiment.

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

The [system design](ARCHITECTURE.md) describes how to fork a world, intervene on communication and measure the difference. The orchard is live. GPU training and costly messages are planned.
