# Atlas of the Soul

[Explore in 3D](https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/) · [Listen to the score](https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/vespers.mp3) · [Original illustrated version](https://github.com/andrewBatutin/advent-of-slop-16-interactive-map/tree/v1.0.0)

Day 16 of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/16/). Eight islands occupy the vertices of a rotating [16-cell](https://en.wikipedia.org/wiki/16-cell), a four-dimensional figure with four pairs of opposite points. The Self holds the center. Visit each island for a scene from Jung’s writing, a reflection, a question and a miniature duel between two sides of the same idea.

## Explore

- Drag or use the arrow keys to orbit. Pinch or scroll to zoom. Pan with two fingers or Shift and drag.
- Move the fourth-dimension slider or press play to turn the figure in two perpendicular planes.
- Select an island or choose one from **Symbol index**. Hide its reading to inspect the sculpture. The arrows beside its name take you between islands.
- In **Free flight**, drag to look, use WASD or the stick to fly, and press Q or E to descend or rise. Escape returns to the map.
- Tap a fighting pair or choose **Watch duel** in a reading. **Watch duels** on the map starts at the Self. Use the arrows to travel or enable **Auto tour** to change islands at each renewal. The book button returns to the reading.
- **Sound** plays *Vespers for the Soul* with the duels. Switch music and effects on or off independently and adjust their levels in **Guide**. **Effects** in a close-up also works alone.
- Pause freezes all nine duels. Reduced motion starts them paused. The illustrated **2D map** is available without WebGL 2 or WebAssembly.

## Nine encounters

Each pair shares a symbol and a magical ability. The bars show remaining will. When one figure fades, both colors reunite in the island’s emblem. The pair returns for another round.

| Island | Keeper | Adversary | What a spell can do |
| --- | --- | --- | --- |
| The Soul | Moth Pilgrim | Oblivion | Recover energy |
| The Desert | Dune Walker | Mirage | Delay the next opposing spell |
| The Shadow | Mirror Knight | The Double | Recover part of the will taken |
| The Serpent | Jade Dancer | Old Coil | Cast again sooner |
| Death | Bell Keeper | Denial | Strike harder against low will |
| The Tree of Life | Briar Warden | The Blight | Regain will |
| The Sun | Dawn Herald | Eclipse | Spend remaining energy for a stronger flare |
| The Egg | Pearl Guard | Doubt | Form a protective shell |
| The Self | The Witness | Division | Recover some of the gap in will |

Eighteen rule-based agents run locally in WebAssembly at 50 simulation steps per second. They choose when to approach, withdraw, ward, dodge, strike or cast. Each weighs distance, energy, recent hits, recovery time and the opponent’s movements. All nine encounters keep running while you follow one. Opening a dialog, hiding the tab or switching to the paper map suspends the simulation.

## Sources

- [C. G. Jung, *The Red Book: Liber Novus*](https://www.jungiananalysts.org.uk/wp-content/uploads/2016/10/C.-G.-Jung-Liber-Novus-The-Red-Book.pdf), edited by Sonu Shamdasani. Each entry cites its chapter or the introduction. The retellings, questions, symbolic pairings, duels and artwork are original interpretations. The combatants are invented for this atlas.
- The original score combines organ, strings, harp and drum samples from [Versilian Studios Chamber Orchestra 2 Community Edition](https://versilian-studios.com/vsco-community/) with synthesized choir and bells. [Sample collection](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e).
- The duel effects use original [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) synthesis. Oscillators, filtered noise and a generated stereo room response produce the impacts, air, chimes and renewal sounds.
- [EB Garamond](https://fontsource.org/fonts/eb-garamond) and [Cinzel](https://fontsource.org/fonts/cinzel) are served locally. The project uses the [Quesma template and sharing badge](https://github.com/QuesmaOrg/advent-of-slop-template).

## How it was made

OpenAI Codex running GPT-6 built the atlas. [AssemblyScript](https://www.assemblyscript.org/) compiles the projection, terrain, glowing paths, camera physics and fighter decisions to WebAssembly. [Three.js](https://threejs.org/) draws the meshes with WebGL 2. Each articulated miniature uses one mesh with a small set of joint matrices. A reusable particle buffer per island draws the sparks and trails. The optional Python tools in `tools/` recreate the sky, stone texture, skull mesh and stereo score. The session through the duel build and preview recorded 40,827,403 tokens, including 40,239,095 cached input tokens and 158,825 output tokens.

## Run locally

Use `pnpm install` and `pnpm dev`. Run `pnpm build` to compile and test the engine, check TypeScript and build the static site. With Chrome installed, `pnpm test` also runs the browser suite against the build. To check a deployment, run `node tests/atlas.mjs https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/`. GitHub Actions publishes pushes to `main`.
