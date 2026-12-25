# skdrh.com

Personal site of Salman Khan (skdrh). A wall with a sign you can take apart,
four projects, and a way to say hi.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
npm run lint
```

No environment variables, no database, no trackers. Every page is static.

## Changing the content

| File               | What it holds                                              |
| ------------------ | ---------------------------------------------------------- |
| `data/projects.ts` | The four projects: the home page line and the full page    |
| `data/site.ts`     | Name, address, links, and the short list of earlier work   |
| `data/about.ts`    | Story, jobs, rules, tools, questions                       |
| `public/skdrh-body.webp` | The taped-up print on the wall, a square crop of the illustrated portrait |
| `public/work/`     | Screenshots, always in pairs: `name-light` and `name-dark` |

## Adding a project

1. Add it to `PROJECTS` in `data/projects.ts` and its slug to the `Project` type.
2. Give it a colour in `app/globals.css` (`.p-<slug>`, day and night),
   and repeat the day colour as `colour` for the share image. Set `--title` too
   (and `titleColour`) if the name should not be plain ink.
3. Draw its small mark in `components/marks.tsx`.
4. Build its toy in `components/toys/` and register it in `index.tsx`.

The page, sitemap, `/llms.txt` and structured data follow on their own.

## How the sign works

`components/wall.tsx`. The letters are SVG outlines traced from the dragon logo
(`data/glyphs.ts`), hung exactly over the painted logo behind them
(`public/skdrh-dragon.svg`). Physics is matter-js, loaded once the page is
idle. Nothing runs until someone touches the sign, and the loop stops when everything lies
still. The headline is a set of shelves, so letters land on the words.

Each letter is pushed out from the wall by `lib/extrude.ts` (`DEPTH`), and the
glass rods inside it, with their clamps and faults, are laid out in `data/rods.ts`.

With the lights off the dragon is neon, in four circuits (perch, body, two
wings) baked to `public/neon-*.webp` by `node scripts/bake-neon.mjs`, and
its eye is a flipbook of fire from `node scripts/bake-fire.mjs`. The rusty plate behind the letters
is `node scripts/bake-plate.mjs`. With them
on it is the same tubes in clear glass. `lib/glitch.ts` makes it blink and flap,
and tears the letters. The tag under it (its letters are in `data/scrawl.ts`; pull it hard and its chains snap) says Open or Asleep by the clock at UTC+5
(`isOpen` in `lib/time.ts`).
