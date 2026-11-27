# Eye Candy Motion

A Codex skill for building cinematic interfaces whose geometry, motion and readouts agree. Install it in a project, give it an object and an interaction, and use the included examples to check the result.

[Open the interactive gallery](https://taburley.github.io/eye-candy-motion/)

[![Sectioned centrifugal pump and its drive assembly](docs/pump-preview.png)](https://taburley.github.io/eye-candy-motion/skills/eye-candy-motion/assets/pump-cutaway/)

| Try it | What to inspect |
| --- | --- |
| [Centrifugal pump](https://taburley.github.io/eye-candy-motion/skills/eye-candy-motion/assets/pump-cutaway/) | Switch from cutaway to exploded, select the impeller and orbit the assembly. Change the drive observation to stale. Inspect the last reading and the stationary rotor. |
| [Conveyor signal lab](https://taburley.github.io/eye-candy-motion/skills/eye-candy-motion/assets/conveyor.html) | Compare a stopped belt, a lost sensor and a speed above the display range. Read the observation table to check what the trend draws. Then [inspect a loading rack](https://taburley.github.io/eye-candy-motion/skills/eye-candy-motion/assets/conveyor.html#transfer-stock) where the carrier can fall behind even with space to spare. |

Both examples use synthetic observations and serve their assets locally. The pump is an illustrative dimensional assembly. Its slowed rotor shows feedback state. Hydraulic performance and manufacturer dimensions are outside the example’s scope.

## Install

Give Codex this instruction, then open a new session.

```text
Use $skill-installer to install skills/eye-candy-motion from https://github.com/taburley/eye-candy-motion.
```

For a project-local installation, copy [skills/eye-candy-motion](skills/eye-candy-motion) into the project's `.agents/skills/` directory. The resulting path is `.agents/skills/eye-candy-motion/SKILL.md`. Each installation includes both working examples, the renderer, reusable helpers and the review guides.

## Use it on your own project

```text
Use $eye-candy-motion on our fleet playback screen. A dispatcher needs to select
a vehicle and see where its last position came from. Use our existing route
geometry, timestamps and components. Keep the selected vehicle in view when
opening the inspector. Show me what happens when the second GPS fix is missing,
with reduced motion enabled and on a phone.
```

Supply a representative record, one missing or disputed input, and the action your user needs to take. The [skill instructions](skills/eye-candy-motion/SKILL.md) connect those inputs to the scene. The [art direction guide](skills/eye-candy-motion/references/art-direction.md) walks through silhouette, lighting, camera and interaction. The [inspection patterns](skills/eye-candy-motion/references/inspection-patterns.md) cover sticky columns, shareable evidence, dimensioned sections and explicit gaps.

## Run and verify locally

From the repository root, start a local server and open [the gallery on localhost](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Run the model and geometry tests with Node.js 22 or later. The browser test installs the skill into a temporary project, serves that copy locally, exercises its controls and checks for external requests.

```sh
node --test
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser_smoke.py
```

The [CI workflow](.github/workflows/verify.yml) runs these checks on pushes and pull requests. The [review exercises](skills/eye-candy-motion/references/review.md) cover the parts that need a human eye, including camera framing and the physical interpretation of the drawing.

## Contribute

A useful contribution starts with a reproducible visual problem. Include the input, the expected visible change and a still frame or test that demonstrates the difference. For a new subject, describe one construction or measurement detail that a domain expert can check. Include the source and redistribution terms for any imported model, texture, font or code.

The original skill, examples and checks are released under [MIT](LICENSE). The bundled Three.js files retain their own [MIT notice and pinned upstream provenance](skills/eye-candy-motion/assets/pump-cutaway/NOTICE.md).
