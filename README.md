# Skerdian Shehaj — Portfolio

A simple, responsive personal portfolio built with HTML and CSS. No dependencies, build step, JavaScript, API keys, or environment variables are required.

## Contents

- Introduction and core skills
- Three public projects with GitHub source links
- Professional background and areas of focus
- AI credentials (Anthropic Claude Academy and IBM SkillsBuild) with links to each public verification page
- GitHub, LinkedIn, and email contact links

## Edit

- Update content and links in `index.html`.
- Adjust colors, spacing, and responsive layouts in `styles.css`.
- Replace `favicon.svg` to change the browser icon.

## Run locally

From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000.

## Resume

`resume/Skerdian_Shehaj_Resume.pdf` is a one-page A4 resume generated with ReportLab. To rebuild it: `pip install reportlab`, then `python resume/build_cv.py resume/Skerdian_Shehaj_Resume.pdf` (uses DejaVu Sans; adjust the font path in the script on Windows/macOS).

## Deploy on Vercel

Import this GitHub repository using the Other framework preset. Leave the build and install commands empty; serve the repository root. `vercel.json` contains these settings. The connected production branch is `master`.

The existing `CNAME` file is preserved for the repository's separate GitHub Pages configuration. Vercel domains are managed independently.

## Project descriptions

Descriptions reflect the public repository code and documentation. The Wild Oasis and WorldWise are labeled as practice projects. No client results or production metrics are claimed.

## Design notes
The page is styled as an AI-agent session. Everything is plain HTML first; `site.js` adds a scripted hero replay (not a live model), hover/tap attention arcs on headline words, a scroll "context" meter, a command line and Ctrl/Cmd-K palette, and a hidden debug view. `llms.txt` and JSON-LD describe the same facts for agents. Fonts (Instrument Serif, Geist Mono) are self-hosted in `fonts/` under the SIL OFL. No build step and no third-party requests.

## Hosting and security
The site is served from `www.skerdi.tech` (Vercel, see `vercel.json`). `vercel.json` sets a strict Content-Security-Policy and other security headers. The CSP allows the one inline theme script in `index.html` by its SHA-256 hash, so if that script is edited, recompute the hash and update `vercel.json`. `robots.txt`, `sitemap.xml`, `llms.txt`, `og.png` and a custom `404.html` live at the root.
