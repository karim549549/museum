# PRD

## Goal
Show a designer's catalogs as a museum the visitor walks through. Each piece on the wall is one catalog from the designer's Pinterest. The full catalog stays on Pinterest.

Designer's Pinterest: https://www.pinterest.com/tarekhania6/

## Pages
| Route | Contents |
| --- | --- |
| `/` | 3D museum (grid view as fallback) |
| `/contact` | Form and social links |

There are no detail pages.

## Must have
- Every catalog on the wall with its cover image and title.
- Scroll or swipe to walk, cursor to look around.
- Click a piece to fly to it and see a panel with "View full catalog", which opens that catalog on Pinterest in a new tab.
- Going back is smooth, and returning from Pinterest keeps your place.
- Zoom-in intro and loading screen.
- Flat grid for reduced motion, no WebGL 2, or software graphics, with real links to each catalog.

## Not in version 1
Shop, accounts, admin panel, blog, second room, auto tour.

## Limits
- Free hosting and free tools only.
- Vercel's free Hobby plan is for non-commercial use. Check its terms before launching a paid client's site.

## Preview first
We choose the pieces and build a live preview on Vercel. The client sees it, comments, and we change it.

- Preview uses real catalog names and links, with our own placeholder covers. Real covers go in only after the client approves and confirms the rights.
- Preview pages are marked `noindex` and labelled "Preview".

## Ask the client after the preview
- Which catalogs to keep, add or remove, and which cover for each.
- Rights to the cover images.
- Domain, deadline, contact email.
