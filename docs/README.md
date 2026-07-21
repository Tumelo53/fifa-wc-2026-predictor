# Foster-Melliar website redesign (concept)

A modern, fast, mobile-first redesign concept for [fostermelliar.co.za](https://fostermelliar.co.za) —
built as plain HTML/CSS/JS with **zero dependencies, zero build step and no external requests**,
so it scores near-perfect on performance out of the box and can be hosted anywhere
(Vercel, Netlify, GitHub Pages, cPanel) or used as the design reference for a WordPress theme rebuild.

## Pages

| File | Purpose |
|---|---|
| `index.html` | Homepage — hero, accreditations, course tracks, approach, steps, testimonials, CTA |
| `courses.html` | Filterable course catalogue (ITIL® 4, Microsoft, CompTIA, people development) with live search |
| `academy.html` | Learnerships, internships, NQF-aligned qualifications + employer FAQ |
| `about.html` | Story, stats, accreditations, exam centre |
| `contact.html` | Contact details + enquiry form (demo `mailto:` handler — swap for a real form endpoint) |

## Highlights

- **Design system in one place** — every colour/font/radius is a CSS custom property at the top of
  `css/styles.css`; re-skin the entire site by editing ~20 tokens.
- **Fast by construction** — no frameworks, no webfonts, no external images; inline SVG icons and
  gradient artwork only. Single small CSS + JS file.
- **SEO-ready** — unique titles/descriptions, canonical URLs, Open Graph tags, JSON-LD structured
  data (Organization, Course list, ContactPage), `sitemap.xml`, `robots.txt`, semantic landmarks.
- **Accessible** — skip link, focus styles, ARIA on nav/filters, keyboard-friendly, respects
  `prefers-reduced-motion`.
- **Mobile-first** — hamburger nav, fluid type scale, responsive grids.
- **Conversion-focused** — persistent "Enquire now" CTA, per-course enquiry buttons, group-training
  and learnership CTAs on every page.

## Before going live

1. Replace placeholder testimonials with real learner feedback (marked in `index.html`).
2. Wire the contact form to a real handler (Formspree, WordPress plugin, or CRM) in `js/main.js`.
3. Drop in the real Foster-Melliar logo (replace the `FM` brand mark) and official accreditation logos.
4. Confirm course list, durations and current schedules with the training team.
5. Add real photography of classrooms/learners in the `.split-media` slots if desired.

## Preview locally

```bash
cd foster-melliar-redesign
python3 -m http.server 8080
# open http://localhost:8080
```
