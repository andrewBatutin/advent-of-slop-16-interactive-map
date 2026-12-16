# Atlas of the Soul

[Explore in 3D](https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/) · [Listen to the score](https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/vespers.mp3) · [Original illustrated version](https://github.com/andrewBatutin/advent-of-slop-16-interactive-map/tree/v1.0.0)

Day 16 of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/16/). Eight islands occupy the vertices of a rotating [16-cell](https://en.wikipedia.org/wiki/16-cell), a four-dimensional figure with four pairs of opposite points. The Self holds the center. Visit each island for a scene from Jung’s writing, a reflection, and a question.

## Explore

- Drag or use the arrow keys to orbit. Pinch or scroll to zoom. Pan with two fingers or Shift and drag.
- Move the fourth-dimension slider or press play to turn the figure in two perpendicular planes.
- Select an island or choose one from **Symbol index**. Hide its reading to inspect the sculpture. The arrows beside its name take you between islands.
- In **Free flight**, drag to look, use WASD or the stick to fly, and press Q or E to descend or rise. Escape returns to the map.
- Toggle **Sound** to hear *Vespers for the Soul*. Adjust the volume in **Guide**. The **2D map** also works in browsers without WebGL 2 or WebAssembly.

## Sources

- [C. G. Jung, *The Red Book: Liber Novus*](https://www.jungiananalysts.org.uk/wp-content/uploads/2016/10/C.-G.-Jung-Liber-Novus-The-Red-Book.pdf), edited by Sonu Shamdasani. Each entry cites its chapter or the introduction. The retellings, questions, symbolic pairings and artwork are original interpretations.
- The original score combines organ, strings, harp and drum samples from [Versilian Studios Chamber Orchestra 2 Community Edition](https://versilian-studios.com/vsco-community/) with synthesized choir and bells. [Sample collection](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e).
- [EB Garamond](https://fontsource.org/fonts/eb-garamond) and [Cinzel](https://fontsource.org/fonts/cinzel) are served locally. The project uses the [Quesma template and sharing badge](https://github.com/QuesmaOrg/advent-of-slop-template).

## How it was made

OpenAI Codex running GPT-6 built the atlas. [AssemblyScript](https://www.assemblyscript.org/) compiles the projection, terrain, glowing paths and camera physics to WebAssembly. [Three.js](https://threejs.org/) draws the meshes with WebGL 2. The optional Python tools in `tools/` recreate the sky, stone texture, skull mesh and stereo score. The session through local 3D verification recorded 19,064,216 tokens, including 18,757,729 cached input tokens and 88,906 output tokens.

## Run locally

Use `pnpm install` and `pnpm dev`. Run `pnpm build` to compile and test the engine, check TypeScript and build the static site. With Chrome installed, `pnpm test` also runs the browser suite against the build. To check a deployment, run `node tests/atlas.mjs https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/`. GitHub Actions publishes pushes to `main`.
