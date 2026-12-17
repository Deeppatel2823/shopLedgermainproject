'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const initDatabase = require('../scripts/init-db');
const demo = require('../data/demo.json');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');
const ledger = require('../lib/ledger');
const reports = require('../lib/reports');
const config = require('../config');
const store = require('../lib/store');
const app = require('../server');

test('demo initialization creates a balanced ledger and preserves existing records', (t) => {
  const dir = fs.mkdtempSync(path.join(__dirname, '..', 'data', 'test-'));
  const file = path.join(dir, 'db.json');
  t.after(() => {
    if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(dir);
  });

  assert.equal(initDatabase(dir), true);
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(db, demo);
  const report = reports.getGstReconciliation(db);
  assert.ok(report.totalChecked > 0);
  assert.equal(report.mismatchCount, 0);

  db.products[0].stock++;
  fs.writeFileSync(file, JSON.stringify(db));
  assert.equal(initDatabase(dir), false);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), db);
});

test('cancelling an order restores physical stock once and preserves reservations', () => {
  const db = structuredClone(demo);
  const items = [{ id: 1, qty: 2 }, { id: 2, qty: 1 }];
  inventory.reserve(db.products, items);
  const order = orders.add(db, { items });
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.deepEqual(db.products, demo.products);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual(db.products, demo.products);
});

test('successive Khata payments from the form add numeric amounts', () => {
  const db = structuredClone(demo);
  assert.equal(ledger.recordSettlement(db, 2, '10.25').ok, true);
  const payment = ledger.recordSettlement(db, 2, '20.75');
  assert.equal(payment.customer.totalSettled, 31);
  assert.equal(payment.customer.balance, 737.6);
  assert.equal(ledger.recordSettlement(db, 2, 'invalid').ok, false);
  assert.equal(db.settlements.length, 2);
});

test('export reads data only for a configured, matching bearer token', async (t) => {
  const read = t.mock.method(store, 'read', () => structuredClone(demo));
  t.mock.method(store, 'write', () => assert.fail('Unexpected database write'));
  const original = config.adminKey;
  t.after(() => { config.adminKey = original; });
  const token = randomBytes(32).toString('hex');
  const headers = { Authorization: 'Bearer ' + token };
  config.adminKey = '';
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/admin/export';

  assert.equal((await fetch(url)).status, 403);
  assert.equal((await fetch(url, { headers })).status, 403);
  config.adminKey = token;
  assert.equal((await fetch(url)).status, 403);
  assert.equal((await fetch(url + '?key=' + token)).status, 403);
  assert.equal((await fetch(url, { headers: { Authorization: 'Basic ' + token } })).status, 403);
  const wrong = { Authorization: 'Bearer ' + randomBytes(32).toString('hex') };
  assert.equal((await fetch(url, { headers: wrong })).status, 403);
  assert.equal(read.mock.callCount(), 0);

  const result = await fetch(url, { headers });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await result.json(), demo);
});
