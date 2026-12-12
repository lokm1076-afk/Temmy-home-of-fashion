# Maison Adaeze — Nigerian Women's Fashion Store (Phase 1)

React + TypeScript + Tailwind + Supabase. "Maison Adaeze" is a placeholder: change it in the `website_settings` table (key `store`), or from the Admin dashboard once Phase 2 is in.

## What is in Phase 1
- Database (`supabase/migrations/001_schema.sql`, `002_functions.sql`): products, variants, categories, orders, payments, coupons, shipping zones (all 36 states + FCT), tracking updates, homepage sections, social links, settings. Row Level Security on every table, admin role, storage bucket.
- Seed data (`supabase/seed.sql`): 37 delivery zones, 13 categories, 12 sample products with variants, homepage sections, social links.
- Edge functions: `create-order` (prices, stock, shipping and coupon are recomputed server-side) and `verify-payment` (Paystack and Flutterwave verified with secret keys kept in Supabase secrets).
- Storefront: homepage driven by `homepage_sections`, live search suggestions, shop filters and sorting, product page (variants, live stock, WhatsApp inquiry, share buttons), cart with coupons, checkout with state/city delivery fee, pickup, payments, order tracking by order number + phone, accounts (profile, addresses, orders, wishlist, password), floating WhatsApp button, Meta and TikTok pixel hooks.

## Setup
1. Create a Supabase project; run the two migrations then `seed.sql` in the SQL editor.
2. `cp .env.example .env` and fill the URL, anon key and public gateway keys.
3. `npm install && npm run dev`
4. Deploy functions: `supabase functions deploy create-order verify-payment`, then
   `supabase secrets set PAYSTACK_SECRET_KEY=... FLUTTERWAVE_SECRET_KEY=...`
5. Sign up on the site, then make yourself admin:
   `update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`

## Not yet built (next phases)
- Phase 2: Admin dashboard UI (overview, products, categories, orders + invoices + CSV export, customers, homepage editor, settings, image upload).
- Phase 3: Shipping management UI, social/WhatsApp settings UI, marketing UI, email and WhatsApp Business notifications, order confirmation emails.
Until Phase 2, content can be edited directly in the Supabase table editor.

## Notes
- This code was written without being able to install packages or compile it, so expect a few type or runtime fixes on first `npm run build`.
- Card orders are created before payment; unpaid ones stay `pending` and do not reserve stock.
- Sample images are Unsplash placeholders; replace them with your own photos.
