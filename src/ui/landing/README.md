# Landing page

A one-page introduction to ReachFlow, served by the same local server as the planner:

```sh
python src/application/server.py
# open http://127.0.0.1:3000/landing/
```

- `index.html`, `landing.css`, `landing.js` and `tour-demo.js`: the page. There is no build step and no external requests.
- **Style:** glassmorphism. One sky gradient runs down the whole page, with soft colour fields and a fixed grain layer; every panel (nav, tabs, windows, cards, formulas) is frosted glass over it. The cloud artwork has been removed; six faint equations from the 3-day worked example float in the background and fade as the hero scrolls away.
- **Hero:** the headline, one sentence and two buttons. Below it, a glass window sits inside three counter rings (128 ticks, one per schedule; a ring of the plan's numbers; and a progress ring with a dot per day), showing a real planner result for 7 days, 7 contacts and a gap of 1 (D = 1, P = 128, N = 128, from `POST /api/generate`). It is drawn in HTML, not a screenshot, so it stays sharp at any size. If the planner's output changes, update those numbers and the four preview rows in `index.html`.
- **Tour:** the copy and five steps sit on the left; on the right, a laptop built from CSS 3D planes (lid, bezel, screen, hinge, keyboard deck with speaker grilles, trackpad, front and side edges; a generic design with no maker's branding). The metal is brushed aluminium (stretched SVG noise over gradients), and the screen glare and the highlights on the lid and deck slide as the laptop turns. The screen runs the **live planner** (`tour-demo.js`): it loads `../` in an inert iframe at 1280 × 877 and plays each step on it, with a cursor that clicks the steppers, types into the fields and presses Generate, and a camera that zooms and pans to what changed. The step loops while it is showing. Because it is the real page, the tour never goes stale when the planner changes; if the planner's element names change, update the selectors in `tour-demo.js`.
- **Screenshots:** `assets/shots/*.png` show the end of each demo step at 1280 × 877, captured at 1752 × 1200. They are the tab panel's alt text and its fallback: with reduced motion, without GSAP, when the page is opened from disk, or if the planner fails to load, the screen shows them instead. Re-capture them if the planner UI changes.

## Motion

`landing.js` uses GSAP, ScrollTrigger and Lenis, loaded as plain scripts from `assets/vendor/`:

- **Intro:** the nav drops in, the headline rises line by line from behind a mask, the sentence and buttons fade up, the counter rings open out, and the result window rises, its numbers and schedule rows arriving one after another.
- **Scroll:** six low contrast worked-example equations drift and fade away as the hero scrolls out, the hero text lifts away, the result window tilts flat as it comes into view, and the progress ring fills from a quarter to a full circle. The tick ring and the number ring turn slowly in opposite directions (CSS). Lenis smooths the scrolling and the in-page links.
- **Tour:** the screen plays the live planner demo for the selected step (see above). On screens at least 900px wide, the section pins. The first stretch of scrolling opens the laptop's lid; each later stretch turns the laptop to a new angle while its screen switches to the next step, and the progress rail beside the steps fills. Clicking a step scrolls to it. On smaller screens nothing pins: the lid opens as the laptop scrolls into view, and the steps work as normal tabs.
- **How it works:** on screens at least 900px wide, the section pins. On the left, a wheel of step names (Skip or use, Multiply, List them all, Send nothing) turns one notch per stretch of scrolling, the active name sharp and the rest fading and blurring around the curve. On the right, the matching glass card is dealt onto a stack: the old card lifts away, the new one lands, and its detail animates in (the factor chips, the six cadences, the drafts tray). The recursion tree on the first card draws itself as the section arrives. On smaller screens the wheel is hidden and the four cards are a plain column.
- **Reveals:** section headings and the closing band fade up as they enter.

The CSS runs the ring rotation, the tab cross-fade and the button hover states. With `prefers-reduced-motion: reduce`, there is no smooth scrolling, pinning or GSAP animation: the page is static and the tabs switch instantly. If the vendor scripts fail to load, all content is still visible and works.

## Assets

| Path | Notes |
| --- | --- |
| `assets/logo-mark.png` | ReachFlow mark, cropped from the full logo (also the favicon) |
| `assets/drafts-tray.svg` | The "sends nothing" illustration |
| `assets/shots/*.png` | Planner screenshots: the tour's fallback and alt text |
| `assets/fonts/` | Geist (Latin subset), under the SIL Open Font License 1.1. The licence text sits beside the font file |
| `assets/vendor/gsap.min.js`, `assets/vendor/ScrollTrigger.min.js` | GSAP 3.12.5 and its ScrollTrigger plugin, under GSAP's standard no-charge licence (https://gsap.com/standard-license) |
| `assets/vendor/lenis.min.js` | Lenis 1.1.13 smooth scrolling, under the MIT licence (`LICENSE-lenis.txt`) |

All SVG artwork is original to this project. The sky style (gradient and glass panels) takes inspiration from reference designs shared by the team. No artwork, branding, wording or claims were copied from them.

## Content rules

The page follows the PRD invariants. It makes no claims about sales or reply rates (INV-002), and no awards, press mentions or testimonials. Every number is either from the worked example (the six cadences on the "Lists every one" card come from `POST /api/generate` for it) in `docs/backend-math-spec.md` or shown in a real screenshot of the planner.
