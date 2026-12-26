# Saree Store: shop + admin portal + payments (MERN)
Name : Rachit Jain

Three programs, one command: the **API** (Express + MongoDB), the customer **shop** (React, port 5173) and a separate **admin portal**
(React, port 5174). Online payments use **Razorpay** (UPI, cards, net banking) plus **cash on delivery**. An AI stylist ("Meera") uses Google Gemini.

> **Going live?** Read `deploy/DEPLOY.md`: a step-by-step guide for the low-cost setup
> (one VPS + MongoDB Atlas free M0 + nightly `mongodump` backups, about ₹500 to ₹650 a month).

## Run it on your computer
1. Install Node 20+. Create a free MongoDB Atlas cluster, a database user, and allow your IP in Network Access.
2. `npm run install:all`
3. `cp server/.env.example server/.env` (Windows: `copy`) and fill in at least `MONGO_URI`, `JWT_SECRET`, `PEPPER`
   (generate each: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Optional now: `GEMINI_API_KEY`, Cloudinary, Razorpay TEST keys.
4. Demo data and your admin account:
   ```
   cd server
   npm run seed                                                   # 12 sarees, customers, 30 days of sample orders (demo only!)
   npm run seed:admin -- "Owner Name" you@example.com YourPassword123
   cd ..
   ```
5. `npm run dev` starts all three (API :5000, SHOP :5173, ADMIN :5174), coloured and labelled in one terminal.
   Or one per terminal: `npm run server`, `npm run shop`, `npm run admin`.

Demo shopper login: `demo@customer.com` / `Demo@12345`. Admin login: the account you created with `seed:admin`, at http://localhost:5174.

## Payments (Razorpay) and cash on delivery
- Leave `RAZORPAY_*` empty and only cash on delivery is offered. Add TEST keys (`rzp_test_...`) to try online payment; the checkout shows the Razorpay window.
- **Flow:** the server reserves stock, prices the order from the database and creates a Razorpay order; the customer pays in Razorpay's window; the server verifies
  Razorpay's signature and marks the order paid. A webhook (`POST /api/payments/webhook`) does the same if the customer closes the tab after paying.
- Unpaid online orders hold stock for **30 minutes**, then cancel automatically and release the stock (the expiry job first asks Razorpay whether a payment actually arrived).
- Customers can pay later, or cancel until the shop starts packing; paid orders are refunded automatically on cancel. Admins can refund from the admin Orders board,
  and online orders cannot be shipped until paid. Cash on delivery becomes "paid" when you mark it delivered.
- Optional shipping charge: `SHIPPING_FEE` and `FREE_SHIPPING_ABOVE` in `server/.env` (0 = free shipping).
- Webhook setup, test checklist and going live: `deploy/DEPLOY.md` section 10.

## What is in the shop
Hover any saree for quick actions, colour swatches that recolour the saree, filters (material, occasion, price, stock) + search + sorting stored in the URL,
My Wardrobe (wishlist), cart, checkout, order tracking, cancel/pay-later, account page, forgot/reset password by email, AI stylist (English/Tamil/Hindi),
SEO tags + `sitemap.xml` + `robots.txt`, and the policy, contact and about pages that Razorpay checks before going live.

## Admin portal (port 5174, separate login)
Dashboard (sales, best sellers, top customers, low stock), products (upload, colours, supplier, barcode, AI descriptions, edit price/stock, delete),
orders with payment status, refunds, tracking and "needs attention" flags, and in-store barcode sales that update live stock. Only users with role `admin` can log in.

## Model photos ("this saree on a model")
In the admin, **Products > Model photo** shows the saree photo next to a picture of a fictional model wearing it. Shoppers then see it when they hover
a saree in the shop, and as an **On model** view on the product page (labelled "AI-generated model photo").
The prompt (`buildModelPhotoPrompt` in `server/prompts/geminiPrompts.js`) tells Gemini to copy the saree's body colour, border, pallu and fabric exactly.
- **Automatic:** the *Generate with AI* button sends the saree photo + prompt to Gemini. Google's API has **no free tier for image output**, so this needs billing
  enabled on your Gemini project. Google's own price examples were roughly 5 to 7 US cents per picture when checked (June 2026): confirm before relying on it.
- **Free:** *Show the free method* gives you the same prompt to paste, with the saree photo, into the free Gemini app (or Google AI Studio's website). Download the picture
  and upload it in the admin. The free app's limits and features change, so this isn't guaranteed.
- Either way the picture is only a **preview** until you tick "I checked this photo against the real saree". AI can shift a shade or invent a border, and mismatches cause returns.
- Pictures are stored on Cloudinary if configured, otherwise in `server/public/uploads` on your server (included in the nightly backup).

## Gemini (chatbot and descriptions)
Prompts live in `server/prompts/geminiPrompts.js`. Model names are in `server/.env` and tried in order:
`GEMINI_TEXT_MODEL=gemini-3.5-flash-lite,gemini-3.8-flash`. Run `cd server && npm run check:gemini` to see which models your key can use.
Image generation (model photos, and the optional `npm run gen:images` website photos) needs billing; the site works fine without it. Image model names change often (the old `-preview` names were shut down in June 2026), so use `npm run check:gemini -- --image`.

## Tests
```
npm test                                   # rules, signatures, chatbot filters (no database, no keys needed)
cd server && MONGO_URI=mongodb://.../saree_test npm run test:integration
```
The integration test runs the real order, payment, webhook, cancel, refund and expiry flows with a fake Razorpay. It wipes its database and refuses to run
unless the database name ends in `_test`.

## Edit these before launch
- `server/config/store.js`, `client/src/config/store.js` (name, address, phone, hours) and `client/src/config/policies.js` (shipping, returns, privacy, terms).
  The policy texts are starting points, **not legal advice**: have them checked.
- `client/src/pages/About.jsx` (your story).
- Real product photos: transparent PNG/WebP cut-outs work best for the colour preview. Optional AI model photos: `cd server && npm run gen:images` (needs image billing).

## Folders
```
server/   Express API: models, controllers, services (razorpay, orders, mailer, gemini), jobs, scripts, tests
client/   customer shop (React + Tailwind)
admin/    admin portal (React + Tailwind)
deploy/   Caddyfile, PM2 config, deploy/backup/restore scripts, DEPLOY.md
```
