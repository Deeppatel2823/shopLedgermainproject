# ShopLedger

ShopLedger is a local point of sale for retail and wholesale orders, inventory, customer credit (Khata), settlements and printable GST invoices. Checkout and invoices share the same discount and tax calculation.

## Install and run

Use Node.js 24 with npm. From the repository root, run these commands in PowerShell.

```powershell
Set-Location .\ShopLedger-main
npm install
npm run init-db
npm start
```

Open [ShopLedger](http://127.0.0.1:3000) on the same computer. Stop the server with Ctrl+C. Run all further npm commands from the directory containing `package.json`.

On a fresh install, `npm run init-db` creates `data/db.json` from the synthetic `data/demo.json`. It leaves an existing database untouched. If a database already exists, the app uses those records, and sales and settlements change them. Use a fresh installation for demonstration transactions.

The demo includes four products, two credit accounts and order #2001. In **Order History**, open that invoice to see a ₹800 subtotal, ₹80 SAVE10 discount, ₹48.60 GST and ₹768.60 total. **Inventory & GST Audit** should show no mismatches.

## Configuration

All settings are optional. Set environment variables in the process that starts the app, or copy the blank template once and edit the local file.

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
```

`npm start` loads `.env` when present. Existing process variables take precedence. Restart after changing configuration.

| Variable | Purpose | Default |
| --- | --- | --- |
| `SHOPLEDGER_HOST` | Address to listen on | `127.0.0.1` |
| `PORT` | HTTP port | `3000` |
| `SHOPLEDGER_ADMIN_KEY` | Admin export bearer token | Blank, export disabled |
| `SHOP_NAME`, `SHOP_ADDRESS`, `SHOP_PHONE`, `SHOP_GSTIN` | Public shop and invoice details | Demo name and placeholders |

## Admin export and data privacy

To enable `GET /api/admin/export`, set `SHOPLEDGER_ADMIN_KEY` to a new random secret, such as 32 random bytes encoded as hex, from a password manager. Retire any previous shared key. Supply it only in the `Authorization: Bearer <token>` HTTP header. A missing or blank configuration, a missing or incorrect header, or a URL key alone returns HTTP 403.

The export contains the entire database. Keep credentials, local data, backups and exports out of Git and logs. The export key protects only this endpoint. Other POS and customer routes have no login. Keep the loopback default unless you have network access controls and HTTPS in place.

## Tests

```powershell
npm test
node --test test/invoice.test.js
```

`npm test` runs the full Node test suite. The second command runs only invoice checks. Tests use synthetic fixtures, a temporary directory under `data/` for initialization checks, and a loopback server for export checks. They do not need an existing database, a configured export key or a running app.
