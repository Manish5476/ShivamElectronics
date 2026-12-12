# Shivam Electronics

Full-featured React/Vite ecommerce and showroom platform for Shivam Electronics, Surat.

## Features

- Home, category, product, offer, gallery, showroom, cart and enquiry experiences
- Electronics and furniture catalogue
- EMI, stock, delivery and showroom purchase flows
- Multilingual storefront
- Supabase-backed CMS and admin panel
- Reusable token-based storefront and admin themes

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run typecheck
```

The primary Shivam theme is `shivam-showroom`. It uses terracotta, cream and espresso design tokens and can be switched in the Appearance Studio.

## Supabase setup

Create `.env` locally:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Restart Vite after changing `.env`.

For GitHub Pages, add the same two values as repository Actions secrets named:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The Pages workflow passes these secrets into the Vite build. Changes to secrets require a new workflow run or push.
