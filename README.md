# Atlas of the Soul

[Explore the map](https://andrewbatutin.github.io/advent-of-slop-16-interactive-map/) · [Advent of AI Slop](https://advent-of-slop.quesma.com/day/16/), Day 16

Eight symbols occupy the vertices of a [16-cell](https://en.wikipedia.org/wiki/16-cell), a four-dimensional figure with four pairs of opposite points. The Self sits at its center. Turn the slider to rotate in two perpendicular planes, drag to change the view, or zoom and pan. Select a symbol for a scene, a reflection, and a question.

## Sources

- [C. G. Jung, *The Red Book: Liber Novus*](https://www.jungiananalysts.org.uk/wp-content/uploads/2016/10/C.-G.-Jung-Liber-Novus-The-Red-Book.pdf), edited by Sonu Shamdasani. Entries cite *Liber Primus*, *Liber Secundus*, *Scrutinies*, and the editor’s introduction. The retellings, questions, geometry, and symbolic pairings are original interpretations.
- [EB Garamond](https://fontsource.org/fonts/eb-garamond) and [Cinzel](https://fontsource.org/fonts/cinzel) are served locally.
- The page uses the [Quesma template](https://github.com/QuesmaOrg/advent-of-slop-template) and its sharing badge.

## How it was made

OpenAI Codex running GPT-6 wrote the TypeScript and SVG map, drew the illustrated plates and landscape with Python, and tested it with Playwright. Web Audio synthesizes the optional soundscape. The session recorded 2,525,675 tokens through preview capture, including 2,432,098 cached input tokens and 23,881 output tokens.

## Run locally

Use `pnpm install`, then `pnpm dev`. With Chrome installed, run `node tests/atlas.mjs` against the development server. Run `pnpm build` to check types and build the static site. GitHub Actions publishes pushes to `main`.
