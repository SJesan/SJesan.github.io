# sadikuljesan.me

Personal portfolio for **M. M. Sadikul Islam** — CSE student and aspiring AI/ML engineer.
Static HTML, CSS, and vanilla JavaScript, deployed with GitHub Pages on the custom domain
`sadikuljesan.me`.

## Pages

- `/` — single-page portfolio: about, projects, research, experience, skills, achievements, contact.
- `/projects/rxbondhu/` — RxBondhu case study.
- `/projects/framedit/` — FramedIt case study.
- `/404.html` — custom not-found page.
- `/sitemap.xml`, `/robots.txt` — SEO.

## Run locally

No build step or dependencies are required. Serve the folder over HTTP so root-relative links
(`/styles.css`, `/projects/…`) resolve correctly:

```powershell
python -m http.server 8080
```

On macOS or Linux, use `python3 -m http.server 8080` instead.

Then open <http://localhost:8080>.

Opening `index.html` directly with `file://` works for the homepage, but the case-study links and
root-relative assets expect a server.

## Checks

```powershell
npx --yes html-validate@latest index.html 404.html projects/rxbondhu/index.html projects/framedit/index.html
npx --yes lighthouse@latest http://127.0.0.1:8080/ --preset=desktop
npx --yes lighthouse@latest http://127.0.0.1:8080/
```

`script.js` has no dependencies and no console output. The site is checked at 320–1440 px, in both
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
styles.css                  all styles, light/dark tokens, responsive rules
script.js                   theme toggle, mobile menu, scroll state, reveals, copy email
404.html                    custom 404
favicon.svg                 MS monogram
sitemap.xml                 three indexable URLs
robots.txt                  crawl rules + sitemap
Sadikul_Islam_CV.pdf        downloadable CV
assets/
  og-image.png              1200×630 social preview
  fonts/space-mono-700-latin.woff2  self-hosted display font
  projects/*.svg            original illustrations for the two featured projects
  profile.jpg               unused unless a photo is confirmed
projects/
  rxbondhu/index.html       case study
  framedit/index.html       case study
```

## Content rules

- Display name is **M. M. Sadikul Islam**; “Jesan” appears only in usernames and handles.
- No date of birth, ID/passport details, home address, or phone number are published.
- No invented projects, metrics, dates, certificates, testimonials, or proficiency scores.
- The body uses the system UI font stack; headings use a self-hosted Space Mono subset to keep the
  page fast and avoid third-party font requests.
- Unconfirmed items live in HTML comments marked `TODO (owner)` and must not be published as facts.
- `Sadikul_Islam_CV.pdf` is the public website CV and omits the phone number. Do not replace it with
  the application version, which includes the phone number.
- The source content pack is not committed; it contains a phone number and other personal details.
