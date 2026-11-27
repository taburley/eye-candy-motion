# Eye Candy Motion

A portable Codex skill for building data-driven graphics people can inspect. It covers interface motion, instrument and chart semantics, camera behavior, evidence comparisons and narrow-screen interaction.

## Install

Ask Codex: `Use $skill-installer to install skills/eye-candy-motion from https://github.com/taburley/eye-candy-motion.` Start a new session to discover the skill. If your setup doesn’t include the installer, clone the repository and install a project-local copy.

```sh
git clone https://github.com/taburley/eye-candy-motion.git
```

Copy the directory [skills/eye-candy-motion](skills/eye-candy-motion) into the target project's `.agents/skills/` directory. The resulting path is `.agents/skills/eye-candy-motion/SKILL.md`. If a skill of the same name already exists there, compare the two before replacing it. The repository folder itself can stay outside the consuming project's version history.

For example, ask Codex to “Use $eye-candy-motion to show how an instrument reading changes the conveyor speed cue. Let me inspect the last reading when the sensor stops reporting.” Each installed copy includes the example and technical references.

## Try the example

From this checkout, run `python -m http.server 8000 --bind 127.0.0.1` and open [the conveyor example](http://127.0.0.1:8000/skills/eye-candy-motion/assets/conveyor.html). It uses synthetic messages and local files. Select **Signal lost**, then **Stopped**, and compare the indicator, clock, motion and trend. The drawing reports belt speed in metres per second. Its speed cue saturates at the top of the display range.

Run `node --test tests/motion.test.mjs` for the dependency-free checks. They cover observation age, zero, unknown input, motion preferences, saturation and breaks in a trend.

## License

The skill, example and tests are available under the [MIT License](LICENSE). The installable skill directory also includes the copyright and permission notice. If you add a font, model, texture or dataset, record its source, license and any required attribution alongside it.

See the [skill](skills/eye-candy-motion/SKILL.md) and the [review exercises](skills/eye-candy-motion/references/review.md).
