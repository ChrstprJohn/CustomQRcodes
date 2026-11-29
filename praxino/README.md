# Praxino landing page

BrandQR's standalone landing page built with React, Vite, Tailwind CSS, and GSAP. Home, Benefits, Pricing, and FAQ are sections of the same page.

Install the shared BrandQR dependencies with `pnpm install` at the repository root first. Then run these commands from `praxino`.

```sh
pnpm install
pnpm dev
pnpm build
```

Serve `dist` with an HTML fallback to `index.html` for the sign-in and account routes.

The Sign in button uses BrandQR's existing Google sign-in and takes authenticated users to their QR codes at `/profile`. This preview uses the BrandQR configuration from the repository root. For Google sign-in, include the preview's callback (for example, `http://127.0.0.1:5185/auth/callback`) and any deployed callback in the Supabase Auth redirect allow list.

The source of the photography, copy, and design is [Praxino by Akbarali Khasanov](https://www.framer.com/marketplace/templates/praxino/). The demo imagery and Onest are served locally from `public/media`. See the [template license terms](https://www.framer.com/legal/community-terms#7) and [Onest license](./ONEST-LICENSE.txt).
