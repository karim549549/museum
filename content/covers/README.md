# Cover images

Drop the client's image for each board here, named after the work's `slug` in `content/works.json`:

| Board | File name |
|---|---|
| ALC | `alc.jpg` |
| Summer Collection | `summer-collection.jpg` |
| GN Private Label | `gn-private-label.jpg` |
| ALC Spring Roof Shoot | `alc-spring-roof-shoot.jpg` |
| ALC Denims Shoot | `alc-denims-shoot.jpg` |
| HANA | `hana.jpg` |

`.jpg`, `.jpeg`, `.png`, `.webp` and `.avif` all work. Any shape works: the painting on the wall takes the image's real shape.

Then run:

```
npm run covers
```

It writes `public/works/<slug>.webp` and `<slug>-480.webp`, puts the real width and height into `works.json`, and keeps a placeholder for any board that has no image yet. Commit `public/works/` and `content/works.json`; the originals in this folder are not committed (see `.gitignore`).

Only use images the client owns or has the right to show.
