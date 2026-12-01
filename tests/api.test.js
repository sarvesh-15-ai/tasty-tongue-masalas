const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tempDbPath = path.join(os.tmpdir(), `tasty-tongue-test-${Date.now()}.db`);
process.env.TT_DB_PATH = tempDbPath;
process.env.ADMIN_PIN = '1234';

const { createAppServer } = require('../server');

let server;
let baseUrl;

before(async () => {
  server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${tempDbPath}${suffix}`;
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
});

describe('Tasty Tongue Masalas Full-Stack API', () => {
  it('serves health check and all 15 seeded masala products', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.products, 15);

    const prodRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(prodRes.status, 200);
    const prodData = await prodRes.json();
    assert.equal(prodData.products.length, 15);
    assert.ok(prodData.products.some((p) => p.slug === 'kulambu-milagai-thool'));
    assert.ok(prodData.products.some((p) => p.slug === 'karuppu-kavuni-kanji-mix'));
  });

  it('creates an order with server-computed totals and tracks it', async () => {
    const createRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: 'Ananya Krishnan',
        phone: '9944982329',
        address: '42 South Masi Street',
        city: 'Madurai',
        pincode: '625001',
        delivery_type: 'Standard Delivery',
        payment_method: 'UPI on Delivery',
        items: [
          { slug: 'sambar-powder', pack_size: '250g', quantity: 2 }, // 195 * 2 = 390
          { slug: 'moringa-idli-podi', pack_size: '100g', quantity: 2 } // 95 * 2 = 190
        ]
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.order.subtotal, 580);
    assert.equal(created.order.delivery_fee, 0); // Free >= 499
    assert.equal(created.order.total, 580);
    assert.match(created.order.order_code, /^TT-2026-/);
    assert.ok(created.whatsapp_url.includes('wa.me/919944982329'));

    const trackRes = await fetch(`${baseUrl}/api/orders/${created.order.order_code}`);
    assert.equal(trackRes.status, 200);
    const tracked = await trackRes.json();
    assert.equal(tracked.order.customer_name, 'Ananya Krishnan');
    assert.equal(tracked.items.length, 2);
  });

  it('rejects invalid order payloads and enforces admin PIN', async () => {
    const badOrder = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_name: 'A', phone: '123', items: [] })
    });
    assert.equal(badOrder.status, 400);

    const unauthAdmin = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { 'x-admin-pin': '9999' }
    });
    assert.equal(unauthAdmin.status, 401);

    const authAdmin = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { 'x-admin-pin': '1234' }
    });
    assert.equal(authAdmin.status, 200);
    const dash = await authAdmin.json();
    assert.ok(dash.orders.length >= 3);
  });

  it('saves customer inquiries and serves frontend HTML', async () => {
    const inqRes = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Suresh Babu',
        phone: '9876543210',
        topic: 'Bulk / Wholesale Order',
        message: 'Looking for 25kg Sambar Powder and Chicken Masala quote.'
      })
    });
    assert.equal(inqRes.status, 201);

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('Tasty Tongue Masalas'));
  });
});
