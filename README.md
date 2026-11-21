# Xensible

Company website for Xensible, an AI fluency training and coaching business for
teams, leaders, and individual professionals.

## Local Development

```bash
npm install
npm run dev
```

The booking CTAs and embedded contact calendar default to the Xensible Calendly
AI Consultation event at `https://calendly.com/philstilwell/ai-consultation`. To test a different
Calendly event URL locally, set `VITE_CALENDLY_URL` before starting Vite.

## Production Build

```bash
npm run build
```

The build renders every supported route to a complete HTML file, including its
title, description, canonical URL, and structured data. GitHub Pages serves these
files at the existing extensionless addresses (for example, `resources.html` at
`/resources`). React attaches the interactive controls to that initial HTML.

The final build step checks every sitemap page, local links and assets, locked
curriculum/instructor pages, and the generated 404 page. A failed check stops
publication. Unknown addresses remain real 404s; they no longer redirect through
the home page. Add new routes to `staticPagePaths` in `src/App.tsx`, and add public
indexable pages to `public/sitemap.xml`.
