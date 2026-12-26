# SPOOLA

**A 3D social feed where every post is a printed ribbon you can grab, wind and weave.**

![SPOOLA welcome page: black printed ribbons hang from the top of the screen and a pink ribbon runs along the bottom](docs/screenshots/welcome.jpg)

## Table of Contents

- [Overview](#overview)
- [Project Objectives](#project-objectives)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [UI/UX Design](#uiux-design)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Screenshots & Preview](#screenshots--preview)
- [Video Presentation](#video-presentation)
- [Performance & Optimization](#performance--optimization)
- [Responsive Design](#responsive-design)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

## Overview

SPOOLA is an interactive social feed that turns conversations into objects. Each post is printed on a woven ribbon in a real-time 3D scene. Replies loop around the post they answer, a profile is a wooden spool that fills up, and a community becomes cloth.

The site has two parts: a scroll-driven welcome page, and a working feed with posts, replies, search, activity and profiles.

The visual direction combines near-black surfaces, one quiet column of text, and loops of printed tape. The name, logo, code, 3D models, text and sample people are original.

SPOOLA is a front-end demonstration. There is no server, all sample people and posts are fictional, and everything you write stays in your browser.

## Project Objectives

- Turn a familiar interface into a physical, playful 3D experience.
- Make the 3D meaningful: every ribbon carries the text of a real post in the feed.
- Keep reading comfortable, with plain text always next to the 3D scene.
- Run smoothly on desktop, tablet and mobile with a single WebGL canvas.
- Keep feed rules and ribbon shapes separate from the interface, and cover them with tests.

## Features

### Welcome page

- **Live printing.** Text typed in the form appears on the pink ribbon at once, and can be posted straight to the feed.
- **Ribbons you can touch.** They react to the pointer, and can be grabbed, pulled and released.
- **A story in six chapters.** On scroll, the same ribbons hang, cross the screen, wind on to a spool, plait, weave into cloth and end on a shelf of six spools.
- **Choice of dye.** Click a 3D spool, or use the buttons, to set the colour of your ribbon.

### Feed

| Page | What it does |
| --- | --- |
| **Feed** | *For you*, *Following* and *Saved* tabs, plus topic pages. Ribbons beside the column show the posts around the scroll position. |
| **SPOOLA** | The post hangs as a vertical ribbon and each reply loops around it in its author's colour. |
| **Search** | Finds people, posts and topics. Accents and word order do not matter. |
| **Activity** | Replies, likes, reposts and new followers, with an unread marker. |
| **Spool** | A profile with posts, replies and reposts. The 3D spool gets fuller with every post. Your own name, bio and dye can be edited. |

**Across the feed**

- Like, reply, repost, save, copy a link, follow, and delete your own posts with undo.
- Hovering a post lifts its ribbon, and hovering a ribbon highlights its post.
- Clicking a ribbon opens the post, or scrolls to the reply inside a SPOOLA.
- The composer prints your text on a ribbon as you type, up to 280 characters.
- Dark and light themes.
- Posts, choices and theme are kept after a reload.

## Technologies Used

| Technology | Version | Role |
| --- | --- | --- |
| [Angular](https://angular.dev) | 22.3 | Standalone components, signals, zoneless change detection, lazy routes |
| [Vite](https://vite.dev) | 8.4 | Development server and production build |
| [Analog Vite plugin](https://analogjs.org) | 3.2 | Compiles Angular inside Vite |
| [Three.js](https://threejs.org) | 0.187 | Geometry, materials, lights and shadows |
| [Angular Three](https://angularthree.org) | 5.1 | Three.js scene as an Angular template |
| [GSAP](https://gsap.com) and ScrollTrigger | 3.15 | Transitions, scroll story and small interface animations |
| [Lenis](https://lenis.darkroom.engineering) | 1.3 | Smooth scrolling on the welcome page |
| [TypeScript](https://www.typescriptlang.org) | 6.0 | Strict typing |
| [Vitest](https://vitest.dev) | 5.1 | Unit tests |
| Schibsted Grotesk | 5.3 | Self-hosted variable font from Fontsource, for the interface and the ribbons |

## UI/UX Design

- **Quiet interface, expressive ribbons.** Surfaces, buttons and text are neutral. Colour comes mainly from people's dyes.
- **Colour means a person.** Six dyes (Cochineal, Weld, Indigo, Verdigris, Madder and Undyed) identify authors on avatars, reply lines and ribbons.
- **One typeface.** The same family is used on screen and on the tape, so both feel like one object.
- **Believable materials.** The tape has woven ribs, thickness and printed ink. The spools have wood grain and a brass centre.
- **One continuous set of ribbons.** They change shape between pages instead of being replaced.
- **Accessibility.** Labelled controls, visible focus, a skip link, a native dialog and keyboard shortcuts. The 3D scene is hidden from screen readers because the same content is available as text.
- **Reduced motion.** When the system asks for it, ambient movement and smooth scrolling stop, and chapters change in one step.

| Key | Action |
| --- | --- |
| <kbd>N</kbd> | Write a new post, from any feed page |
| <kbd>/</kbd> | Open search, from any feed page |
| <kbd>Ctrl</kbd> or <kbd>Cmd</kbd> + <kbd>Enter</kbd> | Send the post |
| <kbd>Esc</kbd> | Close the composer |

## Project Architecture

```mermaid
flowchart LR
  V[Views<br/>welcome, feed, SPOOLA,<br/>search, activity, profile] --> F[FeedService<br/>state and storage]
  V --> P[PageService<br/>links a page to its ribbons]
  V --> S[StageService<br/>blending, pointer, camera]
  P --> S
  F --> R[Feed rules<br/>pure functions]
  S --> O[Formations<br/>pure functions]
  S --> T[Strands and spools<br/>physics and geometry]
```

- **Formations.** A formation is a function that returns the resting shape of a ribbon: a path, the direction it faces, its width and its colour. There are nine: `drape`, `line`, `spool`, `braid`, `weave`, `rack`, `wall`, `spoola` and `draft`.
- **Strands.** The scene has twelve ribbons. Each follows its formation through a chain of 64 spring-linked points, then a flat band is swept along the result.
- **Free space.** Every page reports which part of the screen is empty. Formations adapt to that area, which is how one scene serves every layout.
- **Feed rules.** Publishing, deleting, searching and filtering are functions that take a state and return a new one.
- **Procedural assets.** Ribbons, spools, wood grain and avatars are generated in code. The project contains no downloaded 3D model or photo.

## Installation

**Requirements**

- Node.js `22.22.3` or later in version 22, `24.15` or later in version 24, or version 26 and above
- npm
- A browser with WebGL 2

From the project folder:

```bash
npm install
```

## Getting Started

Start the development server, then open `http://localhost:5360`:

```bash
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm test` | Unit tests for feed rules and ribbon shapes |
| `npm run typecheck` | Strict check of TypeScript and Angular templates |

**A first tour**

1. Type a sentence on the welcome page and watch it print.
2. Grab a ribbon, pull it and let go.
3. Scroll to the end and pick a dye from the shelf.
4. Open the feed, then click a ribbon to enter its SPOOLA.
5. Reply, and see your ribbon loop around the post.

## Project Structure

```text
spoola/
├── docs/screenshots/      Images used in this file
├── public/                Favicon
├── src/
│   ├── main.ts            Entry point
│   ├── styles.css         Design tokens and shared styles
│   └── app/
│       ├── core/          Models, dyes, sample data, feed rules, state
│       ├── stage/         WebGL canvas, lights, blending, pointer
│       ├── strands/       Formations, ribbon physics, material, printing, spools
│       ├── ui/            Shell, post, composer, avatar, icons, dye picker
│       └── views/         One component per page
├── tests/                 Unit tests
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
└── vite.config.mts
```

## Configuration

No environment variable or API key is needed.

| Setting | File | Default |
| --- | --- | --- |
| Port for `dev` and `preview` | `vite.config.mts` | `5360`, and the server stops if it is in use |
| Public base path | `vite.config.mts` | `./`, so the build works from any folder on a web server |
| People, posts and activity | `src/app/core/seed.ts` | Fictional sample data |
| Dyes | `src/app/core/dyes.ts` | Six colours |
| Maximum post length | `src/app/core/models.ts` | 280 characters |
| Number of ribbons | `src/app/strands/formations.ts` | 12 |
| Interface colours and font | `src/styles.css` | Dark theme, with a light variant |

Routes use the URL hash (`#/feed`), so static hosting needs no rewrite rule. To restore the sample data, delete the `spoola.feed.v1` key from the browser's local storage and reload.

## Screenshots & Preview

| Winding a spool | Replies as a plait |
| --- | --- |
| ![Pink ribbon winding on to a wooden spool](docs/screenshots/spool.jpg) | ![Three coloured ribbons plaited together](docs/screenshots/plait.jpg) |

| Ribbons woven into cloth | Choosing a dye |
| --- | --- |
| ![Twelve printed ribbons woven over and under each other](docs/screenshots/weave.jpg) | ![Shelf of six wooden spools in different colours](docs/screenshots/dyes.jpg) |

| Feed | SPOOLA |
| --- | --- |
| ![Feed with ribbons showing the visible posts](docs/screenshots/feed.jpg) | ![SPOOLA with five replies looped around a vertical ribbon](docs/screenshots/spoola.jpg) |

| Composer | Profile |
| --- | --- |
| ![Composer printing text on a pink ribbon](docs/screenshots/compose.jpg) | ![Profile page with a yellow spool](docs/screenshots/profile.jpg) |

**Light theme**

![Feed in the light theme](docs/screenshots/light.jpg)

**Mobile**

| Welcome | Plait | Feed | SPOOLA |
| --- | --- | --- | --- |
| ![Welcome page on a phone](docs/screenshots/mobile-welcome.jpg) | ![Plait chapter on a phone](docs/screenshots/mobile-plait.jpg) | ![Feed on a phone](docs/screenshots/mobile-feed.jpg) | ![SPOOLA on a phone](docs/screenshots/mobile-spoola.jpg) |

## Video Presentation

No video is published for this project yet. Until then, the tour in [Getting Started](#getting-started) shows the full experience in a few minutes.

## Performance & Optimization

- **One WebGL canvas** serves every page.
- **Small scene.** Twelve ribbons share one index buffer, and all spools share their geometry and wood texture.
- **Only what is visible.** Ribbons parked outside the screen are not shaped or drawn. On narrow screens, rendering stops once the text covers the scene.
- **One shadow light**, with a single 2048 px shadow map.
- **Adaptive resolution.** The pixel ratio is capped at 1.75 and drops in steps on slower devices.
- **Prepared shaders.** Spool materials compile while the page loads, so the first spool does not interrupt scrolling.
- **Lazy pages.** Each page loads on demand, and large libraries are split for better caching.

Main production files:

| File | Size | Gzip |
| --- | --- | --- |
| Three.js | 741 kB | 186 kB |
| Angular and related libraries | 319 kB | 98 kB |
| GSAP and Lenis | 138 kB | 51 kB |
| Application core and 3D scene | 46 kB | 19 kB |
| Each page | 3 to 10 kB | 1 to 4 kB |

## Responsive Design

| Screen | Layout |
| --- | --- |
| Desktop, 1100 px and wider | Navigation, text column and ribbons side by side. Labels are hidden below 1240 px. |
| Tablet, 761 to 1099 px | Icon navigation on the left, with the ribbons above the text |
| Mobile, up to 760 px | Bottom navigation, ribbons in the top third, and a composer that opens from the bottom |

Formations also change with the space available. The plait lies down on narrow screens, the shelf becomes two rows of three spools, and hanging loops are fewer and smaller. Layouts were checked in Microsoft Edge at widths of 1440, 1180, 1024, 820, 390 and 320 px.

## Security

- **No data leaves the browser.** The application makes no API calls and uses no analytics, cookies or third-party scripts. Fonts are served with the site.
- **Safe text rendering.** User text goes through Angular's escaped bindings or is drawn on a canvas. It is never inserted as HTML.
- **Validated storage.** Saved data is checked when it is read, and replaced by the sample data if it is damaged.
- **No accounts.** The site never asks for a password or personal details. Local storage is not encrypted, so it should not hold private information.

A public version with real users would need a server with authentication, moderation and rate limiting.

## Future Improvements

- Connect the feed to a server with accounts and live updates.
- Add images to posts, printed on wider ribbons.
- Export a ribbon as an image or a short video.
- Add optional sound for pulling and winding.
- Test on physical phones, Safari and Firefox.
- Add automated browser tests for the main journeys.

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
