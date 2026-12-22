# Museum portfolio: agent handoff

A portfolio shown as a walkable 3D museum. These files hold everything agents need; they do not need to open the reference website.

## How to use
1. Put this folder in the root of an empty project.
2. Read `SETUP.md`, then give your agent `prompts/00-tooling.md`. When its checks pass, move to the next number.
3. Run one prompt per agent session. Each prompt says which files to read.
4. `AGENTS.md` holds the standing rules. For Claude Code, copy it to `CLAUDE.md`.

## Order
| Prompt | Builds | Needs |
| --- | --- | --- |
| 00-tooling | Spec Kit and skills | nothing |
| 01-setup | Project, data file, layout maths | nothing |
| 01b-guardrails | Checks, hook, CI | 01 |
| 02-room | Room, paintings, labels | 01 |
| 03-walk-and-look | Scroll, swipe, keys, cursor look | 02 |
| 04-click-and-return | Fly to painting, panel, back | 03 |
| 05-intro-and-loading | Loading ring, zoom-in intro, phone hint | 03 |
| 06-pages-and-fallback | Grid view, contact | 01 (can run after 02) |
| 07-blender-lighting | Pre-rendered lighting | 02 working |
| 08-qa-and-deploy | Testing, performance, Vercel | all |

## Things you do yourself
- Install Node.js 20 or newer.
- For prompt 07, install Blender 4.2 LTS or newer (free, blender.org).
- Create a free Vercel account and a free form service account (Web3Forms or Formspree).
- Collect the images and texts.
