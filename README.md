# sadikuljesan.me

Personal portfolio for **M. M. Sadikul Islam** — CSE student and aspiring AI/ML engineer.
Static HTML, CSS, and vanilla JavaScript, deployed with GitHub Pages on the custom domain
`sadikuljesan.me`.

The visual system is a dark-first "AI lab" theme: deep navy surfaces, glass cards, cyan/violet
glow, a lazily loaded Three.js neural-network hero, and scroll-linked reveals. All content is the
same as the reviewed content pass; the 3D layer is decoration only.

## Pages

- `/` — single-page portfolio: about, projects, research, experience, skills, achievements, contact.
- `/projects/rxbondhu/` — RxBondhu case study.
- `/projects/framedit/` — FramedIt case study.
- `/404.html` — custom not-found page.
- `/sitemap.xml`, `/robots.txt` — SEO.

## Run locally

No build step is required. Serve the folder over HTTP so root-relative links (`/styles.css`,
`/projects/…`) resolve correctly:

```powershell
python -m http.server 8080
```

On macOS or Linux, use `python3 -m http.server 8080` instead. Then open
<http://localhost:8080>.

Opening `index.html` directly with `file://` works for the homepage, but the case-study links and
root-relative assets expect a server.

## Front-end notes

- **Three.js 0.170.0** (`assets/vendor/three-lite.module.js`, MIT) powers the hero network. It is a
  tree-shaken ES module build of the classes the scene uses, imported dynamically after the `load`
  event, never blocking first paint, and skipped entirely when WebGL is unavailable or
  `prefers-reduced-motion: reduce` is set.
- **No GSAP or Lenis.** Scroll-linked camera movement, counters, reveals, and the timeline draw use
  native IntersectionObserver and `requestAnimationFrame`. There is no scroll-jacking, so keyboard,
  trackpad, and touch scrolling keep native behaviour. Cross-document navigation uses the native View
  Transitions API where supported.
- **Fonts are self-hosted**: Space Grotesk (body and display) and JetBrains Mono (technical labels),
  both variable Latin subsets. No third-party requests.
- **Mobile profile.** The scene drops from 148 to 66 nodes, caps the device pixel ratio at 1.5, and
  disables antialiasing on small screens. Rendering stops when the tab is hidden or the hero leaves
  the viewport. Save-Data and 2G connections skip the scene entirely, and a lost GPU context fades
  back to the CSS fallback instead of leaving a frozen canvas.
- **Social previews.** The homepage and each case study have their own 1200×630 card
  (`assets/og-*.jpg`); `assets/apple-touch-icon.png` is the 180×180 home-screen icon.
- **Theme.** A first visit always opens in dark mode. The header toggle stores an explicit light
  choice in `localStorage`, which is restored on later visits; there is no automatic switch based on
  the operating system preference.
- **Fallback.** A CSS gradient layer sits behind the canvas, so a missing WebGL context, a blocked
  module, or reduced motion still shows a designed hero rather than a blank one.
- **Accessibility.** Text contrast is AA or better in both themes, focus rings are always visible,
  the canvas is `aria-hidden`, navigation never depends on animation, and a static role line replaces
  the typing effect under reduced motion.
- **Startup.** Scroll state is read only after the first painted frame and the scene loads on idle
  after `load`, so neither forces a synchronous layout of the whole page while it is still loading.

## Checks

```powershell
npx --yes html-validate@latest index.html 404.html projects/rxbondhu/index.html projects/framedit/index.html
npx --yes lighthouse@latest http://127.0.0.1:8080/ --preset=desktop
npx --yes lighthouse@latest http://127.0.0.1:8080/
```

`script.js` has no console output. The site is checked at 360, 768, 1280, and 1920 px, in both
themes, with JavaScript disabled, and with `prefers-reduced-motion: reduce`.

## Deploy

The site deploys from the `main` branch via GitHub Pages.

1. Push the branch containing the changes.
2. Merge into `main` (or fast-forward `main`).
3. GitHub Pages publishes automatically. The `CNAME` file keeps the custom domain
   `sadikuljesan.me`, and `https://` is enforced in the repository's Pages settings.

Do not rename `CNAME`, and keep `404.html` at the repository root.

## Structure

```
index.html                  homepage
styles.css                  all styles, dark/light tokens, responsive + motion rules
script.js                   theme, menu, scroll state, counters, reveals, tilt, lazy scene loader
assets/scene.js             Three.js hero network (ES module, lazy loaded)
assets/vendor/              vendored Three.js build
404.html                    custom 404
favicon.svg                 MS monogram
sitemap.xml                 three indexable URLs
robots.txt                  crawl rules + sitemap
Sadikul_Islam_CV.pdf        downloadable CV (phone-free public version)
assets/
  og-image.jpg              1200×630 homepage social preview
  og-rxbondhu.jpg           1200×630 case-study preview
  og-framedit.jpg           1200×630 case-study preview
  apple-touch-icon.png      180×180 home-screen icon
  fonts/                    self-hosted Space Grotesk + JetBrains Mono subsets
  projects/*.svg            original illustrations for the two featured projects
  profile.jpg               unused unless a photo is confirmed
projects/
  rxbondhu/index.html       case study
  framedit/index.html       case study
```

## Dependencies

| Dependency | Version | Why |
| --- | --- | --- |
| Three.js | 0.170.0 (vendored) | WebGL neural-network hero; loaded only when the device supports it. |
| Space Grotesk | Google Fonts, variable Latin subset (self-hosted) | Designed display/body face for the new look. |
| JetBrains Mono | Google Fonts, variable Latin subset (self-hosted) | Small technical labels and metric numerals. |

No package manager, bundler, or runtime dependency is required to publish. The vendored Three.js
build is MIT licensed; the fonts are SIL Open Font License.

## Content rules

- Display name is **M. M. Sadikul Islam**; “Jesan” appears only in usernames and handles.
- No date of birth, ID/passport details, home address, or phone number are published.
- No invented projects, metrics, dates, certificates, testimonials, or proficiency scores.
- Animated counters only use figures already published on the site: 95.9%, 4,680, 23,804, 159.
- Unconfirmed items live in HTML comments marked `TODO (owner)` and must not be published as facts.
- `Sadikul_Islam_CV.pdf` is the public website CV and omits the phone number. Do not replace it with
  the application version, which includes the phone number.
- The source content pack is not committed; it contains a phone number and other personal details.
