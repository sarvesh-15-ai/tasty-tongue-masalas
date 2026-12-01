(() => {
  const CART_KEY = 'tasty_tongue_bag_v1';

  const POLICY_COPY = {
    freshness: `
      <h3>Freshness &amp; Replacement Policy</h3>
      <p>Every Tasty Tongue Masalas pouch is freshly milled in small batches and packed in moisture-barrier pouches.</p>
      <ul>
        <li><strong>Quality Guarantee:</strong> If a pouch arrives damaged, unsealed, or below expectations, contact us at <strong>99449 82329</strong> within 7 days of delivery with your Order ID.</li>
        <li><strong>Fast Replacement:</strong> Verified transit damages or wrong items receive a 100% free replacement or instant refund.</li>
        <li><strong>Storage Tip:</strong> Transfer opened masalas to an airtight glass or steel container away from direct steam and sunlight.</li>
      </ul>
    `,
    shipping: `
      <h3>Shipping &amp; Dispatch Policy</h3>
      <ul>
        <li><strong>Processing Time:</strong> Orders are roasted, packed, and dispatched within 24 hours (Monday – Saturday).</li>
        <li><strong>Standard Delivery:</strong> Free on orders ₹499 and above (flat ₹49 below ₹499). Arrives in 2–4 business days.</li>
        <li><strong>Express Local Dispatch:</strong> Available for ₹79 (free above ₹999) for rapid doorstep delivery in serviceable city zones.</li>
        <li><strong>Order Tracking:</strong> Every order receives a unique <code>TT-2026-...</code> tracking code usable right on our Delivery Information section.</li>
      </ul>
    `,
    privacy: `
      <h3>Privacy Policy</h3>
      <p>We respect your kitchen and your inbox. Information provided during checkout or contact inquiries (name, phone number, delivery address, and email) is used strictly to fulfill your spice orders and share requested order updates.</p>
      <p>We never sell, rent, or share customer contact lists with third-party marketers.</p>
    `,
    terms: `
      <h3>Terms of Service</h3>
      <ul>
        <li>All prices listed in Indian Rupees (₹) are inclusive of standard packaging.</li>
        <li>Custom or bulk wholesale orders above 10 kg may require a 50% advance confirmation via our order desk (<strong>99449 82329</strong>).</li>
        <li>Nutritional mixes (Karuppu Kavuni Kanji Mix, Multi-Grain Health Mix, Immunity Milk Mix) are traditional food products and not intended as medical substitutes.</li>
      </ul>
    `
  };

  const state = {
    products: [],
    selectedCategory: 'All',
    selectedHeat: 'All',
    searchQuery: '',
    selectedPackBySlug: {},
    cart: loadCart(),
    adminPin: ''
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    renderCartBadge();
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  const STATIC_ORDERS_KEY = 'tasty_tongue_static_orders_v1';

  function buildStaticWhatsAppUrl(order, items) {
    const lines = [
      'Hello Tasty Tongue Masalas!',
      `Order ID: *${order.order_code}*`,
      `Customer: ${order.customer_name} (${order.phone})`,
      `Address: ${order.address}, ${order.city} - ${order.pincode}`,
      `Delivery: ${order.delivery_type} | Payment: ${order.payment_method}`,
      '',
      '*Items:*',
      ...items.map((i) => `• ${i.product_name} (${i.pack_size}) x ${i.quantity} = ₹${i.line_total}`),
      '',
      `Subtotal: ₹${order.subtotal}`,
      `Delivery: ${order.delivery_fee === 0 ? 'FREE' : `₹${order.delivery_fee}`}`,
      `*Total: ₹${order.total}*`
    ];
    if (order.notes) lines.push(`Notes: ${order.notes}`);
    return `https://wa.me/919944982329?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function handleStaticFallback(url, options = {}) {
    const catalog = window.TASTY_TONGUE_STATIC_CATALOG;
    if (!catalog) {
      throw new Error('Backend server is unreachable.');
    }
    const method = (options.method || 'GET').toUpperCase();

    if (method === 'GET' && url === '/api/products') {
      return { products: catalog.products };
    }

    if (method === 'POST' && url === '/api/orders') {
      const body = JSON.parse(options.body || '{}');
      const items = (body.items || []).map((reqItem) => {
        const prod = catalog.products.find((p) => p.slug === reqItem.slug || p.id === reqItem.product_id);
        if (!prod) throw new Error('Product not found');
        const pack = prod.weight_options.find((w) => w.label === reqItem.pack_size) || prod.weight_options[0];
        const qty = Math.max(1, Number(reqItem.quantity) || 1);
        return {
          product_id: prod.id,
          product_name: prod.name,
          pack_size: pack.label,
          unit_price: pack.price,
          quantity: qty,
          line_total: pack.price * qty
        };
      });
      if (!body.customer_name || body.customer_name.length < 2) throw new Error('Please enter a valid full name.');
      if (!body.phone || body.phone.replace(/\D/g, '').length < 10) throw new Error('Please enter a valid 10-digit mobile number.');
      if (!body.address || !body.city || !/^\d{6}$/.test(body.pincode || '')) {
        throw new Error('Please provide complete address, city, and 6-digit PIN code.');
      }
      if (items.length === 0) throw new Error('Your spice bag is empty.');

      const subtotal = items.reduce((s, i) => s + i.line_total, 0);
      const deliveryFee = computeDeliveryEstimate(subtotal, body.delivery_type || 'Standard Delivery');
      const orderCode = `TT-2026-${Math.floor(2000 + Math.random() * 7999)}`;
      const order = {
        order_code: orderCode,
        customer_name: body.customer_name,
        phone: body.phone,
        email: body.email || '',
        address: body.address,
        city: body.city,
        pincode: body.pincode,
        delivery_type: body.delivery_type || 'Standard Delivery',
        payment_method: body.payment_method || 'UPI on Delivery',
        notes: body.notes || '',
        subtotal,
        delivery_fee: deliveryFee,
        total: subtotal + deliveryFee,
        status: 'Pending'
      };
      try {
        const saved = JSON.parse(localStorage.getItem(STATIC_ORDERS_KEY) || '{}');
        saved[orderCode] = { order, items };
        localStorage.setItem(STATIC_ORDERS_KEY, JSON.stringify(saved));
      } catch {}
      return { order, items, whatsapp_url: buildStaticWhatsAppUrl(order, items) };
    }

    if (method === 'GET' && url.startsWith('/api/orders/')) {
      const code = decodeURIComponent(url.slice('/api/orders/'.length)).trim().toUpperCase();
      let saved = {};
      try {
        saved = JSON.parse(localStorage.getItem(STATIC_ORDERS_KEY) || '{}');
      } catch {}
      const found = saved[code] || catalog.sampleOrders[code];
      if (!found) throw new Error(`No order found with ID "${code}".`);
      return found;
    }

    if (method === 'POST' && url === '/api/inquiries') {
      const body = JSON.parse(options.body || '{}');
      const msg = `Hello Tasty Tongue Masalas!\nInquiry (${body.topic || 'General'}):\nName: ${body.name}\nPhone: ${body.phone}\nMessage: ${body.message}`;
      window.open(`https://wa.me/919944982329?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      return { inquiry: body };
    }

    if (url.startsWith('/api/admin/')) {
      throw new Error('Kitchen Order Portal requires the Node.js backend (run locally or deploy to Railway/Render).');
    }

    throw new Error('Endpoint unavailable in static mode.');
  }

  async function apiFetch(url, options = {}) {
    try {
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        ...options
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json') && (res.status === 404 || res.status === 405)) {
        return handleStaticFallback(url, options);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    } catch (err) {
      if (err instanceof TypeError) {
        return handleStaticFallback(url, options);
      }
      throw err;
    }
  }

  // Products Loading & Filtering
  async function loadProducts() {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '<p style="color:#6E4A36;">Loading fresh spice blends...</p>';
    try {
      const data = await apiFetch('/api/products');
      state.products = data.products.map((p) => ({
        ...p,
        image_url: String(p.image_url || '').replace(/^\/images\//, './images/')
      }));
      for (const product of state.products) {
        if (!state.selectedPackBySlug[product.slug]) {
          state.selectedPackBySlug[product.slug] = product.weight_options[0]?.label;
        }
      }
      renderProducts();
    } catch (err) {
      grid.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.products.filter((p) => {
      if (state.selectedCategory !== 'All' && p.category !== state.selectedCategory) return false;
      if (state.selectedHeat !== 'All' && p.spice_level !== state.selectedHeat) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.category} ${p.short_desc} ${p.ingredients}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderProducts() {
    const grid = document.getElementById('productsGrid');
    const emptyState = document.getElementById('productsEmpty');
    const items = getFilteredProducts();

    if (items.length === 0) {
      grid.innerHTML = '';
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;

    grid.innerHTML = items
      .map((product) => {
        const selectedLabel = state.selectedPackBySlug[product.slug] || product.weight_options[0].label;
        const selectedOpt =
          product.weight_options.find((opt) => opt.label === selectedLabel) || product.weight_options[0];

        return `
          <article class="product-card" data-slug="${escapeHtml(product.slug)}">
            <div class="product-accent-bar" style="background:${escapeHtml(product.accent_color)}"></div>
            <div class="product-card-banner">
              <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy" />
              ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
              <span class="spice-chip">${escapeHtml(product.spice_level)}</span>
            </div>
            <div class="product-card-body">
              <span class="product-cat-label">${escapeHtml(product.category)}</span>
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
              <div class="product-subtitle">${escapeHtml(product.subtitle)}</div>
              <p class="product-desc">${escapeHtml(product.short_desc)}</p>

              <div class="pack-selector" role="group" aria-label="Pack size for ${escapeHtml(product.name)}">
                ${product.weight_options
                  .map(
                    (opt) => `
                    <button type="button"
                      class="pack-pill ${opt.label === selectedOpt.label ? 'active' : ''}"
                      data-action="select-pack"
                      data-slug="${escapeHtml(product.slug)}"
                      data-pack="${escapeHtml(opt.label)}">
                      ${escapeHtml(opt.label)} • ₹${opt.price}
                    </button>
                  `
                  )
                  .join('')}
              </div>

              <div class="product-footer">
                <div class="product-price">₹${selectedOpt.price}</div>
                <div class="product-actions">
                  <button type="button" class="btn btn-sm btn-outline" data-action="view-product" data-slug="${escapeHtml(product.slug)}">Details</button>
                  ${
                    product.in_stock
                      ? `<button type="button" class="btn btn-sm btn-primary" data-action="add-cart" data-slug="${escapeHtml(product.slug)}">Add to Bag</button>`
                      : `<button type="button" class="btn btn-sm btn-outline" disabled>Sold Out</button>`
                  }
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Cart Operations
  function addToCart(slug, packLabel, qty = 1) {
    const product = state.products.find((p) => p.slug === slug);
    if (!product || !product.in_stock) return;
    const chosenLabel = packLabel || state.selectedPackBySlug[slug] || product.weight_options[0].label;
    const opt = product.weight_options.find((o) => o.label === chosenLabel) || product.weight_options[0];

    const existing = state.cart.find((item) => item.slug === slug && item.pack_size === opt.label);
    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + qty);
      existing.unit_price = opt.price;
    } else {
      state.cart.push({
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        pack_size: opt.label,
        unit_price: opt.price,
        quantity: qty
      });
    }
    saveCart();
    renderCartDrawer();
    showToast(`Added ${product.name} (${opt.label}) to bag`);
  }

  function updateCartQuantity(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
    renderCartDrawer();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveCart();
    renderCartDrawer();
  }

  function getCartSubtotal() {
    return state.cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  }

  function renderCartBadge() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = String(totalCount);
  }

  function renderCartDrawer() {
    const listEl = document.getElementById('cartItemsList');
    const bannerEl = document.getElementById('freeShipBanner');
    const footerEl = document.getElementById('cartFooter');
    const subtotal = getCartSubtotal();

    if (subtotal >= 499) {
      bannerEl.textContent = 'Yay! You unlocked FREE Standard Delivery on this order.';
    } else if (subtotal > 0) {
      bannerEl.textContent = `Add ₹${499 - subtotal} more to unlock FREE Standard Delivery!`;
    } else {
      bannerEl.textContent = 'Free Standard Delivery on orders ₹499 and above.';
    }

    if (state.cart.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>Your spice bag is empty.</p>
          <button type="button" class="btn btn-sm btn-primary" id="emptyBagShopBtn">Browse Masalas</button>
        </div>
      `;
      footerEl.hidden = true;
      document.getElementById('emptyBagShopBtn')?.addEventListener('click', () => {
        closeCart();
        document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }

    footerEl.hidden = false;
    listEl.innerHTML = state.cart
      .map(
        (item, idx) => `
        <div class="cart-item-row">
          <div class="cart-item-info">
            <strong>${escapeHtml(item.name)}</strong>
            <small>Pack: ${escapeHtml(item.pack_size)} • ₹${item.unit_price} each</small>
            <div class="qty-controls">
              <button type="button" class="qty-btn" data-cart-action="dec" data-index="${idx}">−</button>
              <span>${item.quantity}</span>
              <button type="button" class="qty-btn" data-cart-action="inc" data-index="${idx}">+</button>
            </div>
          </div>
          <div class="cart-item-right">
            <strong>₹${item.unit_price * item.quantity}</strong>
            <button type="button" class="remove-link" data-cart-action="remove" data-index="${idx}">Remove</button>
          </div>
        </div>
      `
      )
      .join('');

    const estDelivery = subtotal >= 499 ? 0 : 49;
    document.getElementById('cartSubtotal').textContent = `₹${subtotal}`;
    document.getElementById('cartDeliveryEst').textContent = estDelivery === 0 ? 'FREE' : `₹${estDelivery}`;
  }

  function openCart() {
    document.getElementById('toast').hidden = true;
    renderCartDrawer();
    document.getElementById('cartBackdrop').hidden = false;
    document.getElementById('cartDrawer').hidden = false;
  }

  function closeCart() {
    document.getElementById('cartBackdrop').hidden = true;
    document.getElementById('cartDrawer').hidden = true;
  }

  // Product Detail Modal
  function openProductModal(slug) {
    const product = state.products.find((p) => p.slug === slug);
    if (!product) return;
    const selectedLabel = state.selectedPackBySlug[slug] || product.weight_options[0].label;
    const selectedOpt = product.weight_options.find((o) => o.label === selectedLabel) || product.weight_options[0];

    const body = document.getElementById('productModalBody');
    body.innerHTML = `
      <div class="product-modal-grid">
        <div>
          <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" class="product-modal-img" />
          <div class="detail-box">
            <strong>Spice Level &amp; Category</strong>
            <span>${escapeHtml(product.category)} • ${escapeHtml(product.spice_level)}</span>
          </div>
        </div>
        <div>
          <span class="section-eyebrow">${escapeHtml(product.badge || 'Small-Batch Recipe')}</span>
          <h2 id="modalProductName" class="modal-title">${escapeHtml(product.name)}</h2>
          <p class="modal-sub">${escapeHtml(product.subtitle)}</p>
          <p style="margin:0 0 0.8rem; color: var(--text-muted); font-size:0.92rem;">${escapeHtml(product.description)}</p>

          <div class="detail-box">
            <strong>Ingredients</strong>
            <span>${escapeHtml(product.ingredients)}</span>
          </div>
          <div class="detail-box">
            <strong>Chef's Usage Tip</strong>
            <span>${escapeHtml(product.usage_tip)}</span>
          </div>

          <div style="margin-top:1rem;">
            <label style="font-size:0.82rem; font-weight:700; display:block; margin-bottom:0.4rem;">Choose Pack Size</label>
            <div class="pack-selector" id="modalPackSelector">
              ${product.weight_options
                .map(
                  (opt) => `
                  <button type="button"
                    class="pack-pill ${opt.label === selectedOpt.label ? 'active' : ''}"
                    data-modal-pack="${escapeHtml(opt.label)}"
                    data-price="${opt.price}">
                    ${escapeHtml(opt.label)} — ₹${opt.price}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:1rem;">
            <strong id="modalLivePrice" style="font-family:'Fraunces',serif; font-size:1.55rem;">₹${selectedOpt.price}</strong>
            ${
              product.in_stock
                ? `<button type="button" class="btn btn-primary" id="modalAddBtn">Add to Spice Bag</button>`
                : `<button type="button" class="btn btn-outline" disabled>Currently Sold Out</button>`
            }
          </div>
        </div>
      </div>
    `;

    let activePack = selectedOpt.label;
    body.querySelectorAll('[data-modal-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePack = btn.dataset.modalPack;
        state.selectedPackBySlug[slug] = activePack;
        body.querySelectorAll('[data-modal-pack]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('modalLivePrice').textContent = `₹${btn.dataset.price}`;
        renderProducts();
      });
    });

    document.getElementById('modalAddBtn')?.addEventListener('click', () => {
      addToCart(slug, activePack, 1);
      document.getElementById('productModalBackdrop').hidden = true;
    });

    document.getElementById('productModalBackdrop').hidden = false;
  }

  // Checkout Modal
  function computeDeliveryEstimate(subtotal, deliveryType) {
    if (deliveryType === 'Bulk Wholesale') return 0;
    if (deliveryType === 'Express Local') return subtotal >= 999 ? 0 : 79;
    return subtotal >= 499 ? 0 : 49;
  }

  function renderCheckoutTotals() {
    const subtotal = getCartSubtotal();
    const deliveryType = document.getElementById('coDelivery').value;
    const fee = computeDeliveryEstimate(subtotal, deliveryType);
    const total = subtotal + fee;

    document.getElementById('checkoutTotalsBox').innerHTML = `
      <div class="cart-summary-line"><span>Items (${state.cart.reduce((s, i) => s + i.quantity, 0)})</span><strong>₹${subtotal}</strong></div>
      <div class="cart-summary-line"><span>${escapeHtml(deliveryType)}</span><strong>${fee === 0 ? 'FREE' : `₹${fee}`}</strong></div>
      <div class="cart-summary-line" style="border-top:1px solid #E8DCCB; padding-top:0.45rem; margin-top:0.45rem; font-size:1.08rem;">
        <span>Total Payable</span><strong>₹${total}</strong>
      </div>
    `;
  }

  function openCheckoutModal() {
    if (state.cart.length === 0) return;
    closeCart();
    document.getElementById('checkoutFormWrapper').hidden = false;
    document.getElementById('orderSuccessWrapper').hidden = true;
    document.getElementById('checkoutError').hidden = true;
    renderCheckoutTotals();
    document.getElementById('checkoutModalBackdrop').hidden = false;
  }

  async function handleCheckoutSubmit(event) {
    event.preventDefault();
    const errBox = document.getElementById('checkoutError');
    const submitBtn = document.getElementById('placeOrderBtn');
    errBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';

    try {
      const payload = {
        customer_name: document.getElementById('coName').value.trim(),
        phone: document.getElementById('coPhone').value.trim(),
        email: document.getElementById('coEmail').value.trim(),
        address: document.getElementById('coAddress').value.trim(),
        city: document.getElementById('coCity').value.trim(),
        pincode: document.getElementById('coPincode').value.trim(),
        delivery_type: document.getElementById('coDelivery').value,
        payment_method: document.getElementById('coPayment').value,
        notes: document.getElementById('coNotes').value.trim(),
        items: state.cart.map((item) => ({
          product_id: item.product_id,
          slug: item.slug,
          pack_size: item.pack_size,
          quantity: item.quantity
        }))
      };

      const data = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      state.cart = [];
      saveCart();

      const successBox = document.getElementById('orderSuccessWrapper');
      document.getElementById('checkoutFormWrapper').hidden = true;
      successBox.hidden = false;
      successBox.innerHTML = `
        <div class="receipt-card">
          <span class="pill-tag" style="background:#DCFCE7; color:#166534;">Order Confirmed</span>
          <h2 class="modal-title" style="margin-top:0.6rem;">Thank you, ${escapeHtml(data.order.customer_name)}!</h2>
          <p style="color:var(--text-muted); margin-top:0.2rem;">Your Order ID is <strong style="color:var(--spice-red);">${escapeHtml(data.order.order_code)}</strong>. Save this code to track kitchen &amp; dispatch status anytime.</p>
          <div style="margin:0.9rem 0; font-size:0.9rem;">
            ${data.items
              .map(
                (i) => `<div class="cart-summary-line"><span>${escapeHtml(i.product_name)} (${escapeHtml(i.pack_size)}) × ${i.quantity}</span><strong>₹${i.line_total}</strong></div>`
              )
              .join('')}
            <div class="cart-summary-line" style="border-top:1px solid #E8DCCB; padding-top:0.5rem; margin-top:0.5rem;">
              <strong>Total (${escapeHtml(data.order.payment_method)})</strong>
              <strong>₹${data.order.total}</strong>
            </div>
          </div>
          <div class="receipt-actions">
            <a href="${escapeHtml(data.whatsapp_url)}" target="_blank" rel="noopener" class="btn btn-primary">Send Receipt on WhatsApp</a>
            <button type="button" class="btn btn-outline" id="trackNewOrderBtn">Track Order Status</button>
          </div>
        </div>
      `;

      document.getElementById('trackNewOrderBtn').addEventListener('click', () => {
        document.getElementById('checkoutModalBackdrop').hidden = true;
        document.getElementById('trackOrderInput').value = data.order.order_code;
        lookupOrder(data.order.order_code);
        document.getElementById('delivery').scrollIntoView({ behavior: 'smooth' });
      });

      // Automatically forward placed order to Tasty Tongue WhatsApp (+91 99449 82329)
      const waWin = window.open(data.whatsapp_url, '_blank', 'noopener');
      if (!waWin || waWin.closed || typeof waWin.closed === 'undefined') {
        window.location.href = data.whatsapp_url;
      }
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order & Send on WhatsApp';
    }
  }

  // Order Tracker
  async function lookupOrder(code) {
    const resultEl = document.getElementById('trackerResult');
    const errorEl = document.getElementById('trackerError');
    resultEl.hidden = true;
    errorEl.hidden = true;

    const cleanCode = String(code || '').trim();
    if (!cleanCode) return;

    try {
      const data = await apiFetch(`/api/orders/${encodeURIComponent(cleanCode)}`);
      const steps = ['Pending', 'Roasting & Grinding', 'Packed', 'Dispatched', 'Delivered'];
      const currentIdx = steps.indexOf(data.order.status);

      resultEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <strong>Order ${escapeHtml(data.order.order_code)}</strong>
          <span class="pill-tag">${escapeHtml(data.order.status)}</span>
        </div>
        <p style="margin:0.35rem 0 0; font-size:0.84rem; color:var(--text-muted);">
          ${escapeHtml(data.order.customer_name)} • ${escapeHtml(data.order.city)} (${escapeHtml(data.order.pincode)}) • ${escapeHtml(data.order.delivery_type)}
        </p>
        <div class="status-stepper">
          ${steps
            .map((step, idx) => {
              let cls = 'step-dot';
              if (currentIdx !== -1) {
                if (idx < currentIdx) cls += ' done';
                else if (idx === currentIdx) cls += ' current';
              }
              return `<div class="${cls}">${escapeHtml(step)}</div>`;
            })
            .join('')}
        </div>
        <div style="font-size:0.84rem; border-top:1px solid #F1E8DA; padding-top:0.65rem;">
          ${data.items
            .map((i) => `<div>• ${escapeHtml(i.product_name)} (${escapeHtml(i.pack_size)}) × ${i.quantity} — ₹${i.line_total}</div>`)
            .join('')}
          <div style="margin-top:0.4rem;"><strong>Total: ₹${data.order.total}</strong> (${escapeHtml(data.order.payment_method)})</div>
        </div>
      `;
      resultEl.hidden = false;
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    }
  }

  // Contact Inquiry Form
  async function handleInquirySubmit(event) {
    event.preventDefault();
    const okBox = document.getElementById('inquiryFeedback');
    const errBox = document.getElementById('inquiryError');
    okBox.hidden = true;
    errBox.hidden = true;

    try {
      await apiFetch('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('inqName').value.trim(),
          phone: document.getElementById('inqPhone').value.trim(),
          email: document.getElementById('inqEmail').value.trim(),
          topic: document.getElementById('inqTopic').value,
          message: document.getElementById('inqMessage').value.trim()
        })
      });
      event.target.reset();
      okBox.textContent = 'Thank you! Your inquiry has been received by our kitchen desk. We will call or message you shortly.';
      okBox.hidden = false;
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  }

  // Kitchen Admin Portal
  async function loadAdminDashboard() {
    const view = document.getElementById('adminDashboardView');
    const data = await apiFetch('/api/admin/dashboard', {
      headers: { 'x-admin-pin': state.adminPin }
    });

    document.getElementById('adminAuthView').hidden = true;
    view.hidden = false;

    const statuses = ['Pending', 'Roasting & Grinding', 'Packed', 'Dispatched', 'Delivered', 'Cancelled'];

    view.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.5rem;">
        <div>
          <h2 class="modal-title">Kitchen Order &amp; Inventory Portal</h2>
          <p class="modal-sub" style="margin-bottom:0;">Live view of Tasty Tongue orders, inquiries, and spice stock.</p>
        </div>
        <button type="button" class="btn btn-sm btn-outline" id="adminRefreshBtn">Refresh Data</button>
      </div>

      <div class="admin-kpis">
        <div class="kpi-box"><small>Total Orders</small><strong>${data.stats.total_orders}</strong></div>
        <div class="kpi-box"><small>Active in Kitchen</small><strong>${data.stats.pending_orders}</strong></div>
        <div class="kpi-box"><small>Gross Sales</small><strong>₹${data.stats.total_revenue}</strong></div>
        <div class="kpi-box"><small>New Inquiries</small><strong>${data.stats.open_inquiries}</strong></div>
      </div>

      <h3 style="margin:0 0 0.5rem;">Recent Orders</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${data.orders
              .map(
                (o) => `
                <tr>
                  <td><strong>${escapeHtml(o.order_code)}</strong><br/><small>${escapeHtml(o.city)}</small></td>
                  <td>${escapeHtml(o.customer_name)}<br/><small>${escapeHtml(o.phone)}</small></td>
                  <td>${o.items.map((i) => `${escapeHtml(i.product_name)} (${escapeHtml(i.pack_size)}) ×${i.quantity}`).join('<br/>')}</td>
                  <td><strong>₹${o.total}</strong><br/><small>${escapeHtml(o.payment_method)}</small></td>
                  <td>
                    <select data-admin-order="${escapeHtml(o.order_code)}">
                      ${statuses
                        .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`)
                        .join('')}
                    </select>
                  </td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <h3 style="margin:0 0 0.5rem;">Customer Inquiries</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr><th>Name &amp; Phone</th><th>Topic</th><th>Message</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${
              data.inquiries.length === 0
                ? '<tr><td colspan="4">No customer inquiries yet.</td></tr>'
                : data.inquiries
                    .map(
                      (inq) => `
                  <tr>
                    <td><strong>${escapeHtml(inq.name)}</strong><br/><small>${escapeHtml(inq.phone)}</small></td>
                    <td>${escapeHtml(inq.topic)}</td>
                    <td>${escapeHtml(inq.message)}</td>
                    <td>
                      <button type="button" class="btn btn-sm btn-outline" data-admin-inq="${inq.id}" data-next-status="${inq.status === 'New' ? 'Reviewed' : 'New'}">
                        ${escapeHtml(inq.status)}
                      </button>
                    </td>
                  </tr>
                `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>

      <h3 style="margin:0 0 0.5rem;">Product Stock Availability</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Product</th><th>Category</th><th>Stock</th></tr></thead>
          <tbody>
            ${data.products
              .map(
                (p) => `
                <tr>
                  <td><strong>${escapeHtml(p.name)}</strong></td>
                  <td>${escapeHtml(p.category)}</td>
                  <td>
                    <button type="button" class="btn btn-sm ${p.in_stock ? 'btn-primary' : 'btn-outline'}" data-admin-stock="${p.id}" data-next-stock="${!p.in_stock}">
                      ${p.in_stock ? 'In Stock' : 'Out of Stock'}
                    </button>
                  </td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('adminRefreshBtn').addEventListener('click', loadAdminDashboard);

    view.querySelectorAll('[data-admin-order]').forEach((select) => {
      select.addEventListener('change', async () => {
        await apiFetch(`/api/admin/orders/${encodeURIComponent(select.dataset.adminOrder)}`, {
          method: 'PATCH',
          headers: { 'x-admin-pin': state.adminPin },
          body: JSON.stringify({ status: select.value })
        });
        showToast(`Order ${select.dataset.adminOrder} updated to ${select.value}`);
        loadAdminDashboard();
      });
    });

    view.querySelectorAll('[data-admin-inq]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/api/admin/inquiries/${btn.dataset.adminInq}`, {
          method: 'PATCH',
          headers: { 'x-admin-pin': state.adminPin },
          body: JSON.stringify({ status: btn.dataset.nextStatus })
        });
        loadAdminDashboard();
      });
    });

    view.querySelectorAll('[data-admin-stock]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/api/admin/products/${btn.dataset.adminStock}`, {
          method: 'PATCH',
          headers: { 'x-admin-pin': state.adminPin },
          body: JSON.stringify({ in_stock: btn.dataset.nextStock === 'true' })
        });
        await loadProducts();
        loadAdminDashboard();
      });
    });
  }

  // Event Wiring
  function bindEvents() {
    // Mobile menu
    const nav = document.getElementById('mainNav');
    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      nav.classList.toggle('open');
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => nav.classList.remove('open'));
    });

    // Header Search
    const searchBar = document.getElementById('headerSearchBar');
    const headerInput = document.getElementById('headerSearchInput');
    const catalogInput = document.getElementById('catalogSearchInput');

    document.getElementById('openSearchBtn').addEventListener('click', () => {
      searchBar.hidden = !searchBar.hidden;
      if (!searchBar.hidden) headerInput.focus();
    });
    document.getElementById('closeSearchBtn').addEventListener('click', () => {
      searchBar.hidden = true;
    });

    function runHeaderSearch() {
      state.searchQuery = headerInput.value;
      catalogInput.value = headerInput.value;
      renderProducts();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    }
    document.getElementById('headerSearchGo').addEventListener('click', runHeaderSearch);
    headerInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runHeaderSearch();
    });

    catalogInput.addEventListener('input', () => {
      state.searchQuery = catalogInput.value;
      renderProducts();
    });

    // Category tabs & quick-jump cards
    function selectCategory(cat) {
      state.selectedCategory = cat;
      document.querySelectorAll('.filter-tab').forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.category === cat);
      });
      renderProducts();
    }

    document.getElementById('categoryTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (btn) selectCategory(btn.dataset.category);
    });

    document.querySelectorAll('[data-jump-category]').forEach((card) => {
      card.addEventListener('click', () => {
        selectCategory(card.dataset.jumpCategory);
        document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Spice heat filters
    document.getElementById('spiceFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-heat]');
      if (!btn) return;
      state.selectedHeat = btn.dataset.heat;
      document.querySelectorAll('.heat-pill').forEach((p) => p.classList.toggle('active', p === btn));
      renderProducts();
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      state.selectedCategory = 'All';
      state.selectedHeat = 'All';
      state.searchQuery = '';
      catalogInput.value = '';
      headerInput.value = '';
      document.querySelectorAll('.filter-tab').forEach((t) => t.classList.toggle('active', t.dataset.category === 'All'));
      document.querySelectorAll('.heat-pill').forEach((p) => p.classList.toggle('active', p.dataset.heat === 'All'));
      renderProducts();
    });

    // Product Grid Actions (event delegation)
    document.getElementById('productsGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const { action, slug, pack } = btn.dataset;
      if (action === 'select-pack') {
        state.selectedPackBySlug[slug] = pack;
        renderProducts();
      } else if (action === 'add-cart') {
        addToCart(slug);
      } else if (action === 'view-product') {
        openProductModal(slug);
      }
    });

    // Cart Drawer
    document.getElementById('openCartBtn').addEventListener('click', openCart);
    document.getElementById('closeCartBtn').addEventListener('click', closeCart);
    document.getElementById('cartBackdrop').addEventListener('click', closeCart);
    document.getElementById('cartItemsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const idx = Number(btn.dataset.index);
      const action = btn.dataset.cartAction;
      if (action === 'inc') updateCartQuantity(idx, 1);
      else if (action === 'dec') updateCartQuantity(idx, -1);
      else if (action === 'remove') removeCartItem(idx);
    });

    // Modals
    document.getElementById('closeProductModal').addEventListener('click', () => {
      document.getElementById('productModalBackdrop').hidden = true;
    });
    document.getElementById('productModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'productModalBackdrop') e.target.hidden = true;
    });

    document.getElementById('proceedCheckoutBtn').addEventListener('click', openCheckoutModal);
    document.getElementById('quickWhatsappCartBtn').addEventListener('click', () => {
      if (state.cart.length === 0) return;
      const subtotal = getCartSubtotal();
      const delivery = subtotal >= 499 ? 0 : 49;
      const lines = [
        'Hello Tasty Tongue Masalas!',
        'I would like to order from my Spice Bag:',
        '',
        ...state.cart.map(
          (i) => `• ${i.name} (${i.pack_size}) x ${i.quantity} = ₹${i.unit_price * i.quantity}`
        ),
        '',
        `Subtotal: ₹${subtotal}`,
        `Est. Standard Delivery: ${delivery === 0 ? 'FREE' : `₹${delivery}`}`,
        `*Estimated Total: ₹${subtotal + delivery}*`
      ];
      const url = `https://wa.me/919944982329?text=${encodeURIComponent(lines.join('\n'))}`;
      const waWin = window.open(url, '_blank', 'noopener');
      if (!waWin || waWin.closed || typeof waWin.closed === 'undefined') {
        window.location.href = url;
      }
    });
    document.getElementById('closeCheckoutModal').addEventListener('click', () => {
      document.getElementById('checkoutModalBackdrop').hidden = true;
    });
    document.getElementById('coDelivery').addEventListener('change', renderCheckoutTotals);
    document.getElementById('checkoutForm').addEventListener('submit', handleCheckoutSubmit);

    // Order Tracker
    document.getElementById('jumpTrackBtn').addEventListener('click', () => {
      document.getElementById('delivery').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => document.getElementById('trackOrderInput').focus(), 400);
    });
    document.getElementById('trackOrderForm').addEventListener('submit', (e) => {
      e.preventDefault();
      lookupOrder(document.getElementById('trackOrderInput').value);
    });
    document.querySelectorAll('[data-track-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('trackOrderInput').value = btn.dataset.trackCode;
        lookupOrder(btn.dataset.trackCode);
      });
    });

    // Contact Inquiry
    document.getElementById('contactForm').addEventListener('submit', handleInquirySubmit);

    // Policy Tabs
    const policyContent = document.getElementById('policyContent');
    function renderPolicy(key) {
      policyContent.innerHTML = POLICY_COPY[key] || POLICY_COPY.freshness;
      document.querySelectorAll('.policy-tab').forEach((t) => t.classList.toggle('active', t.dataset.policy === key));
    }
    document.querySelectorAll('.policy-tab').forEach((tab) => {
      tab.addEventListener('click', () => renderPolicy(tab.dataset.policy));
    });
    renderPolicy('freshness');

    // Admin Portal
    document.getElementById('openAdminBtn').addEventListener('click', () => {
      document.getElementById('adminModalBackdrop').hidden = false;
      document.getElementById('adminAuthError').hidden = true;
      if (state.adminPin) {
        loadAdminDashboard().catch(() => {
          document.getElementById('adminAuthView').hidden = false;
          document.getElementById('adminDashboardView').hidden = true;
        });
      }
    });
    document.getElementById('closeAdminModal').addEventListener('click', () => {
      document.getElementById('adminModalBackdrop').hidden = true;
    });
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('adminAuthError');
      errBox.hidden = true;
      state.adminPin = document.getElementById('adminPinInput').value.trim();
      try {
        await loadAdminDashboard();
      } catch (err) {
        state.adminPin = '';
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
  }

  // Initialize
  renderCartBadge();
  bindEvents();
  loadProducts();
})();
