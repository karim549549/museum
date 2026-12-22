# Deploy

## Keep the current preview
The first preview was an anonymous Vercel deployment that expires after 60 minutes unless claimed.
Open the claim link from the deploy output while signed in to Vercel to keep it.

## Permanent setup (recommended)
1. vercel.com/new → Import `karim549549/museum` → framework Next.js, defaults → Deploy.
   Every push to `main` redeploys.
2. Settings → Environment Variables:
   - `NEXT_PUBLIC_WEB3FORMS_KEY` = the public access key from web3forms.com (free) so the contact form sends.
   - `NEXT_PUBLIC_SITE_URL` = the final URL (used by the sitemap).
3. Domain: Settings → Domains → add the client's domain.
4. Before launch: remove `robots: noindex` in `src/app/layout.tsx` and `contact/page.tsx`, remove the "Preview" badge
   in `src/shared/ui/Header.tsx`, and swap the placeholder covers in `public/works/` (480 and 1600 px webp).
5. Vercel Hobby is for non-commercial use; a paid client site needs a Pro plan or another host.

## Re-bake the lighting
`"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P blender/bake_room.py -- --half --samples 64`
