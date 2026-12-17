# ShopLedger

ShopLedger is a small Node.js/Express point-of-sale app for a kirana and wholesale shop. It provides order entry, inventory tracking, customer Khata credit and settlements, reports, GST reconciliation, and printable invoices. The browser UI is in `public/`; server data is stored in `data/db.json`.

## Project layout

- `server.js` creates the Express app, serves `public/`, mounts the routers, and serves printable invoices.
- `routes/` contains the HTTP handlers for products, orders, customers, and reports.
- `lib/` contains storage and business logic for orders, inventory, pricing, coupons, tax, the customer ledger, reports, dates, and invoices.
- `config.js` reads public shop details and the optional export credential from the environment. It also defines HSN tax slabs, coupon rules and inventory defaults.
- `data/db.json` is private operational data. Only the synthetic `data/demo.json` belongs in Git. Keep tests and demos separate from the operational database.

## Working conventions

- Keep changes focused and compatible with the existing CommonJS and plain JavaScript style unless the task calls for a broader migration.
- Checkout and `lib/invoice.js` both call `pricing.computeTotals()`. Keep discount allocation, GST slabs, rounding and CGST/SGST splitting in the shared calculation. `invoice.computeInvoiceFigures()` maps the result to printable rows. `reports.getGstReconciliation()` compares the recomputed figures with saved orders.
- Product/order line objects currently carry `id`, `sku`, `name`, `hsn`, `price`, and `qty`. Check all consumers before changing their shape.
- Storage reads and writes the whole JSON file synchronously through `lib/store.js`. Consider data consistency and concurrent updates when changing persistence behavior.
- Keep `.env`, operational data, exports and credentials out of Git, logs and test fixtures.

## Known behavior to account for

- `lib/pricing.js` resolves GST from `gstRate`, then the configured HSN slab, then the default rate. The order creation route does not currently put `gstRate` on its line items.
- Invoices use the current HSN and coupon configuration. Consider historical orders before changing those rules.
- `lib/inventory.js` checks each line independently and rejects `qty >= sellable`. Cancelling a sale restores physical stock and preserves wholesale reservations.
- `GET /api/admin/export` requires a matching Authorization bearer token. Missing or blank `SHOPLEDGER_ADMIN_KEY` disables export. Never accept credentials in URLs.

## Running and testing

Run commands from the application directory containing `package.json` with Node.js 24 and npm.

- Install dependencies with `npm install`. For a fresh demo, `npm run init-db` creates the database exclusively and leaves existing files intact.
- `npm start` reads an optional local `.env` and binds to loopback by default. See the repository README for configuration.
- Run `npm test` or `node --test` for the full suite. Tests use synthetic data, an isolated initialization directory and a local HTTP listener. No running server or admin credential is required.
- Run `node --test test/invoice.test.js` for the in-memory invoice suite. Keep both fixed expected amounts and comparisons with checkout, including mixed 5%/12% rates and the SAVE10 cap.
