const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const { db } = require('./db');
const { seedDatabase } = require('./seed');

seedDatabase();

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';
const PUBLIC_DIR = path.join(__dirname, 'public');
const STORE_WHATSAPP_NUMBER = '919944982329';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const VALID_ORDER_STATUSES = [
  'Pending',
  'Roasting & Grinding',
  'Packed',
  'Dispatched',
  'Delivered',
  'Cancelled'
];

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serializeProduct(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category,
    short_desc: row.short_desc,
    description: row.description,
    ingredients: row.ingredients,
    usage_tip: row.usage_tip,
    spice_level: row.spice_level,
    badge: row.badge,
    accent_color: row.accent_color,
    image_url: row.image_url,
    weight_options: JSON.parse(row.weight_options),
    is_featured: Boolean(row.is_featured),
    in_stock: Boolean(row.in_stock),
    sort_order: row.sort_order
  };
}

function isAdminAuthorized(req) {
  const provided = String(req.headers['x-admin-pin'] || '').trim();
  if (!provided || provided.length !== ADMIN_PIN.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(ADMIN_PIN));
}

function generateOrderCode() {
  const num = db.prepare('SELECT COALESCE(MAX(id), 0) + 1001 AS next_num FROM orders').get().next_num;
  const suffix = crypto.randomInt(10, 99);
  return `TT-2026-${num}${suffix}`;
}

function calculateDeliveryFee(subtotal, deliveryType) {
  if (deliveryType === 'Express Local') {
    return subtotal >= 999 ? 0 : 79;
  }
  if (deliveryType === 'Bulk Wholesale') {
    return 0;
  }
  return subtotal >= 499 ? 0 : 49;
}

function buildWhatsAppUrl(order, items) {
  const lines = [
    `Hello Tasty Tongue Masalas!`,
    `Order ID: *${order.order_code}*`,
    `Customer: ${order.customer_name} (${order.phone})`,
    `Address: ${order.address}, ${order.city} - ${order.pincode}`,
    `Delivery: ${order.delivery_type} | Payment: ${order.payment_method}`,
    ``,
    `*Items:*`,
    ...items.map((item) => `• ${item.product_name} (${item.pack_size}) x ${item.quantity} = ₹${item.line_total}`),
    ``,
    `Subtotal: ₹${order.subtotal}`,
    `Delivery: ${order.delivery_fee === 0 ? 'FREE' : `₹${order.delivery_fee}`}`,
    `*Total: ₹${order.total}*`
  ];
  if (order.notes) {
    lines.push(`Notes: ${order.notes}`);
  }
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function serveStaticFile(req, res, pathname) {
  let cleanPath = pathname === '/' ? '/index.html' : pathname;
  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch {
    sendJson(res, 400, { error: 'Malformed URL path' });
    return;
  }

  const resolvedPath = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolvedPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  let fileToServe = resolvedPath;
  if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
    // Serve index.html for clean frontend routes without file extensions
    if (!path.extname(cleanPath)) {
      fileToServe = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(fileToServe).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stream = fs.createReadStream(fileToServe);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  });
  stream.pipe(res);
}

async function handleApi(req, res, urlObj) {
  const { pathname, searchParams } = urlObj;
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/health') {
    const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
    const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    return sendJson(res, 200, {
      status: 'ok',
      brand: 'Tasty Tongue Masalas',
      products: productCount,
      orders: orderCount,
      timestamp: new Date().toISOString()
    });
  }

  if (method === 'GET' && pathname === '/api/products') {
    const category = (searchParams.get('category') || '').trim();
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const spiceLevel = (searchParams.get('spice_level') || '').trim();
    const featured = searchParams.get('featured');

    const rows = db.prepare('SELECT * FROM products ORDER BY sort_order ASC, id ASC').all();
    let products = rows.map(serializeProduct);

    if (category && category !== 'All') {
      products = products.filter((p) => p.category === category);
    }
    if (spiceLevel && spiceLevel !== 'All') {
      products = products.filter((p) => p.spice_level === spiceLevel);
    }
    if (featured === '1' || featured === 'true') {
      products = products.filter((p) => p.is_featured);
    }
    if (q) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.short_desc.toLowerCase().includes(q) ||
          p.ingredients.toLowerCase().includes(q)
      );
    }

    const categories = Array.from(new Set(rows.map((r) => r.category)));
    return sendJson(res, 200, { products, categories, total: products.length });
  }

  if (method === 'GET' && pathname.startsWith('/api/products/')) {
    const slug = pathname.slice('/api/products/'.length);
    const row = db.prepare('SELECT * FROM products WHERE slug = ?').get(slug);
    if (!row) {
      return sendJson(res, 404, { error: 'Product not found' });
    }
    return sendJson(res, 200, { product: serializeProduct(row) });
  }

  if (method === 'POST' && pathname === '/api/orders') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      const msg = err.message === 'PAYLOAD_TOO_LARGE' ? 'Request too large' : 'Invalid JSON payload';
      return sendJson(res, 400, { error: msg });
    }

    const customerName = String(body.customer_name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const address = String(body.address || '').trim();
    const city = String(body.city || '').trim();
    const pincode = String(body.pincode || '').trim();
    const deliveryType = ['Standard Delivery', 'Express Local', 'Bulk Wholesale'].includes(body.delivery_type)
      ? body.delivery_type
      : 'Standard Delivery';
    const paymentMethod = ['Cash on Delivery', 'UPI on Delivery', 'WhatsApp Pay Link'].includes(body.payment_method)
      ? body.payment_method
      : 'Cash on Delivery';
    const notes = String(body.notes || '').trim().slice(0, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      return sendJson(res, 400, { error: 'Please enter a valid full name.' });
    }
    const cleanDigits = phone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      return sendJson(res, 400, { error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (address.length < 5 || city.length < 2 || !/^\d{6}$/.test(pincode)) {
      return sendJson(res, 400, { error: 'Please provide complete address, city, and 6-digit PIN code.' });
    }
    if (rawItems.length === 0) {
      return sendJson(res, 400, { error: 'Your spice bag is empty.' });
    }

    const validatedItems = [];
    for (const item of rawItems) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return sendJson(res, 400, { error: 'Item quantity must be between 1 and 50.' });
      }
      const productRow = item.product_id
        ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(item.product_id))
        : db.prepare('SELECT * FROM products WHERE slug = ?').get(String(item.slug || ''));

      if (!productRow) {
        return sendJson(res, 400, { error: 'One or more selected products no longer exist.' });
      }
      if (!productRow.in_stock) {
        return sendJson(res, 400, { error: `${productRow.name} is currently out of stock.` });
      }

      const options = JSON.parse(productRow.weight_options);
      const pack = options.find((opt) => opt.label === item.pack_size);
      if (!pack) {
        return sendJson(res, 400, { error: `Invalid pack size for ${productRow.name}.` });
      }

      validatedItems.push({
        product_id: productRow.id,
        product_name: productRow.name,
        pack_size: pack.label,
        unit_price: pack.price,
        quantity,
        line_total: pack.price * quantity
      });
    }

    const subtotal = validatedItems.reduce((sum, item) => sum + item.line_total, 0);
    const deliveryFee = calculateDeliveryFee(subtotal, deliveryType);
    const total = subtotal + deliveryFee;
    const orderCode = generateOrderCode();

    db.exec('BEGIN');
    try {
      const orderInsert = db.prepare(`
        INSERT INTO orders (
          order_code, customer_name, phone, email, address, city, pincode,
          delivery_type, payment_method, notes, subtotal, delivery_fee, total, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
      `);
      const result = orderInsert.run(
        orderCode,
        customerName,
        phone,
        email,
        address,
        city,
        pincode,
        deliveryType,
        paymentMethod,
        notes,
        subtotal,
        deliveryFee,
        total
      );

      const itemInsert = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, pack_size, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const item of validatedItems) {
        itemInsert.run(
          result.lastInsertRowid,
          item.product_id,
          item.product_name,
          item.pack_size,
          item.unit_price,
          item.quantity,
          item.line_total
        );
      }

      db.exec('COMMIT');

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
      return sendJson(res, 201, {
        order: createdOrder,
        items: validatedItems,
        whatsapp_url: buildWhatsAppUrl(createdOrder, validatedItems)
      });
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Order creation error:', err);
      return sendJson(res, 500, { error: 'Could not place order. Please try again.' });
    }
  }

  if (method === 'GET' && pathname.startsWith('/api/orders/')) {
    const orderCode = decodeURIComponent(pathname.slice('/api/orders/'.length)).trim().toUpperCase();
    const order = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(orderCode);
    if (!order) {
      return sendJson(res, 404, { error: `No order found with ID "${orderCode}".` });
    }
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    return sendJson(res, 200, {
      order,
      items,
      whatsapp_url: buildWhatsAppUrl(order, items)
    });
  }

  if (method === 'POST' && pathname === '/api/inquiries') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON payload' });
    }

    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const topic = String(body.topic || 'General Inquiry').trim();
    const message = String(body.message || '').trim();

    if (name.length < 2 || phone.replace(/\D/g, '').length < 10 || message.length < 5) {
      return sendJson(res, 400, {
        error: 'Please enter your name, a valid 10-digit phone number, and your message.'
      });
    }

    const result = db
      .prepare('INSERT INTO inquiries (name, phone, email, topic, message) VALUES (?, ?, ?, ?, ?)')
      .run(name, phone, email, topic, message);

    const inquiry = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(result.lastInsertRowid);
    return sendJson(res, 201, { inquiry });
  }

  // Admin endpoints
  if (pathname.startsWith('/api/admin/')) {
    if (!isAdminAuthorized(req)) {
      return sendJson(res, 401, { error: 'Invalid Kitchen Admin PIN.' });
    }

    if (method === 'GET' && pathname === '/api/admin/dashboard') {
      const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
      const orderItems = db.prepare('SELECT * FROM order_items').all();
      const itemsByOrder = new Map();
      for (const item of orderItems) {
        if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
        itemsByOrder.get(item.order_id).push(item);
      }

      const enrichedOrders = orders.map((order) => ({
        ...order,
        items: itemsByOrder.get(order.id) || []
      }));

      const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY id DESC').all();
      const products = db
        .prepare('SELECT * FROM products ORDER BY sort_order ASC')
        .all()
        .map(serializeProduct);

      const revenue = orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total, 0);

      return sendJson(res, 200, {
        stats: {
          total_orders: orders.length,
          pending_orders: orders.filter((o) => o.status === 'Pending' || o.status === 'Roasting & Grinding').length,
          total_revenue: revenue,
          open_inquiries: inquiries.filter((i) => i.status === 'New').length
        },
        orders: enrichedOrders,
        inquiries,
        products
      });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/orders/')) {
      const orderCode = decodeURIComponent(pathname.slice('/api/admin/orders/'.length)).trim();
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      if (!VALID_ORDER_STATUSES.includes(body.status)) {
        return sendJson(res, 400, { error: 'Invalid order status.' });
      }
      const existing = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(orderCode);
      if (!existing) {
        return sendJson(res, 404, { error: 'Order not found.' });
      }
      db.prepare('UPDATE orders SET status = ? WHERE order_code = ?').run(body.status, orderCode);
      const updated = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(orderCode);
      return sendJson(res, 200, { order: updated });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/inquiries/')) {
      const id = Number(pathname.slice('/api/admin/inquiries/'.length));
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      const status = body.status === 'Reviewed' ? 'Reviewed' : 'New';
      db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
      const updated = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id);
      if (!updated) return sendJson(res, 404, { error: 'Inquiry not found.' });
      return sendJson(res, 200, { inquiry: updated });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/products/')) {
      const id = Number(pathname.slice('/api/admin/products/'.length));
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Product not found.' });

      const inStock = typeof body.in_stock === 'boolean' ? (body.in_stock ? 1 : 0) : existing.in_stock;
      const isFeatured = typeof body.is_featured === 'boolean' ? (body.is_featured ? 1 : 0) : existing.is_featured;
      db.prepare('UPDATE products SET in_stock = ?, is_featured = ? WHERE id = ?').run(inStock, isFeatured, id);
      const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      return sendJson(res, 200, { product: serializeProduct(updated) });
    }
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

function createAppServer() {
  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (urlObj.pathname.startsWith('/api/')) {
        await handleApi(req, res, urlObj);
      } else {
        serveStaticFile(req, res, urlObj.pathname);
      }
    } catch (err) {
      console.error('Unhandled server error:', err);
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Internal server error' });
      }
    }
  });
}

if (require.main === module) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`Tasty Tongue Masalas server running at http://localhost:${PORT}`);
  });
}

module.exports = { createAppServer };
