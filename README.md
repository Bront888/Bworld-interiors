# Bworld Interiors

Online store for bedding, curtains, bath and décor, built with **Next.js (App Router) + TypeScript**,
**Postgres (Prisma)** and **Paystack** payments. Customers can pay online *or* send their order on **WhatsApp**.

Categories: Bed Toppers · Pillows · Bedsheets · Duvets · Fur Duvets · Corduroy Duvets · Curtains · Towels ·
Bathing Robes · Decoration Flowers · Decoration Novels.

## Run it locally

```bash
cp .env.example .env        # then fill in the values (see below)
npm install
npx prisma db push          # creates the database tables (orders, products, photos, admin accounts)
npm run admin:create        # creates YOUR admin login (asks for an email and password)
npm run dev                 # http://localhost:3000  (admin: http://localhost:3000/admin)
```

### Environment variables (`.env`)

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon, Supabase, Railway or local Postgres all work). |
| `PAYSTACK_SECRET_KEY` | From the Paystack dashboard → Settings → API Keys. Use `sk_test_…` while testing. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Your WhatsApp number, country code first, digits only (e.g. `2348012345678`). Leave empty to hide WhatsApp buttons. |
| `NEXT_PUBLIC_SITE_URL` | Public site URL (used for the Paystack return link). |

## How ordering works

1. **Online:** cart → checkout form → `POST /api/checkout` saves a `PENDING` order (prices are recalculated on the
   server from the catalogue, never trusted from the browser) and starts a Paystack transaction → customer pays on
   Paystack → returns to `/order/<reference>`, where we verify the payment with Paystack and mark the order `PAID`.
2. **Webhook (backup):** in the Paystack dashboard set the webhook URL to
   `https://YOUR-DOMAIN/api/paystack/webhook`. It verifies Paystack's signature and marks the order `PAID`,
   even if the customer closes the tab before returning.
3. **WhatsApp:** every product page and the cart have an "Order on WhatsApp" button that opens a pre-filled message
   (items, sizes, colours, total).

Orders live in the `Order` table. View them with `npx prisma studio`.

## Manage products (admin dashboard)

Sign in at `/admin` with the account made by `npm run admin:create`. From the dashboard you can:

- **Add** products with photos, sizes, colours and prices.
- **Edit** anything except a product's web address.
- **Archive** a product to hide it from the shop (it can't be bought, but past orders keep working) and **Restore** it later.
- **Delete** a product permanently, only if no order has ever contained it. Otherwise archive it.
- Add more admins and change your password under **Account**.

The shop starts empty: there are no demo products. Categories (Curtains, Duvets, …) are a fixed list in
[`src/lib/products.ts`](src/lib/products.ts); everything else is managed from the dashboard.

Delivery fee and free-delivery threshold are in [`src/lib/config.ts`](src/lib/config.ts).

Run `npm test` for the unit tests.

## Going live checklist

- Swap to your **live** Paystack key and register the webhook URL.
- Set `NEXT_PUBLIC_SITE_URL` to your real domain.
- Add your real products in `/admin` and confirm delivery fees.
- Deploy (Vercel works well) with the same environment variables.
