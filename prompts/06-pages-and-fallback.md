# 06. Grid view and contact

Read first: `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ANIMATIONS.md`

## Task
1. Put title, description and social preview tags on `/`. There are no detail pages.
2. Grid view (ANIMATIONS section 10) whose items link straight to each catalog, used for reduced motion, no WebGL 2, or software graphics (`failIfMajorPerformanceCaveat`). Add a button to switch between room and grid.
3. `/contact` with a form that posts straight to Web3Forms or Formspree. Put the public key in an environment variable. Add a hidden honeypot field, success and error messages, and social links.
4. Add a sitemap.

## Done when
- With JavaScript off, `/` still lists every catalog with its link.
- With reduced motion on, the grid appears and the 3D code is not downloaded.
- A test message arrives (the owner supplies the key).
