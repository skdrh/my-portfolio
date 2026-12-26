# skdrh.com

Personal site of Salman Khan (skdrh). A street with a sign you can take apart,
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
| `public/skdrh-body.webp` | The photo on the wall, a square crop of the illustrated portrait. After changing it run `node scripts/city/photo.mjs` |
| `public/work/`     | Screenshots, always in pairs: `name-light` and `name-dark` |

## Adding a project

1. Add it to `PROJECTS` in `data/projects.ts` and its slug to the `Project` type.
2. Give it a colour in `app/globals.css` (`.p-<slug>`, day and night),
   and repeat the day colour as `colour` for the share image. Set `--title` too
   (and `titleColour`) if the name should not be plain ink.
3. Draw its small mark in `components/marks.tsx`.
4. Build its toy in `components/toys/` and register it in `index.tsx`.

The page, sitemap, `/llms.txt` and structured data follow on their own.

## How the street works

The first screen is a neon street that ends at the dragondevs office, built and lit in Blender by `scripts/city`
(see the README there) and shipped as pictures in `public/city/`: an upright
set for phones and a wide one for everything else. `components/city.tsx` shows
them. By day it is one picture: plain daylight, with the lamps off. At night it is
four, laid over each other as light: the dark street, the city, the blue of the
letters and the rose of the dragon. That is why the lights can come on one after another, and why the wet
road lights up with them. The switch in the header (`components/lights.tsx`)
lets the sun set or rise.

The office at its end belongs to dragondevs, and its screens change. One black cat
lives in the street (`components/cat.tsx`). It is drawn picture by picture on a small
canvas and has a mind instead of a loop: it looks at your pointer, washes, sleeps,
stretches, and climbs down into the street and back up when it feels like it, or
when you touch it. It rests when nobody looks, and only sits there for people who
asked for less motion.

It has to run on a cheap phone too. Only the sky you see is loaded first (the
script in `app/layout.tsx` asks for it early), small phones and laptops get
the `-small` pictures, and the rain lies on top of everything that stands still, so nothing
under it is drawn again. If a machine is still slow, `components/city.tsx`
times its own frames and lets go of the rain, the screens and the steam, and if
that is not enough the cat stays where it sits.

`components/wall.tsx` hangs the things you can touch in front of it. The five
letters are pictures of their own, placed by the outlines in `data/glyphs.ts`,
so they can fall. Physics is matter-js, loaded once the page is idle. Nothing
runs until someone touches the sign, and the loop stops when everything lies
still. The headline, the photo and the "say hi" sign are in the way, so letters
land on them. The photo is a poster, and paper tears: pull at it and a strip comes
off (`components/poster.tsx`). Under it is an older one. A button pastes a new copy.

The dragon's eye is a flipbook of fire from `node scripts/bake-fire.mjs`.
