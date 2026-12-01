const { db } = require('./db');

const PRODUCTS = [
  {
    slug: 'sambar-powder',
    name: 'Sambar Powder',
    subtitle: 'Traditional Arachuvitta Aroma',
    category: 'Everyday Essentials',
    short_desc: 'Slow-roasted lentils, sun-dried Guntur chilies, and fragrant curry leaves for rich, soulful sambar.',
    description:
      'Crafted using a classic Tamil home recipe, our Sambar Powder balances earthy roasted coriander, toor dal, chana dal, fenugreek, and sun-dried red chilies. Ground cool in small batches so every spoonful blooms with homemade warmth.',
    ingredients: 'Coriander seeds, Toor dal, Chana dal, Dried red chilies, Fenugreek seeds, Cumin, Black pepper, Turmeric, Curry leaves, Asafoetida (Hing).',
    usage_tip: 'Stir 2 tsp into simmering dal and tamarind vegetable broth, finish with a ghee mustard-curry leaf tadka.',
    spice_level: 'Medium',
    badge: 'Bestseller',
    accent_color: '#D97706',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 85 },
      { label: '250g', price: 195 },
      { label: '500g', price: 370 }
    ],
    is_featured: 1,
    sort_order: 1
  },
  {
    slug: 'rasam-powder',
    name: 'Rasam Powder',
    subtitle: 'Pepper & Cumin Comfort Blend',
    category: 'Everyday Essentials',
    short_desc: 'Cracked black pepper, roasted cumin, and garlic-friendly aromatics for soothing, tangy rasam.',
    description:
      'A comforting everyday blend built around bold Tellicherry black peppercorn and roasted jeera. Designed to deliver a fragrant, soothing broth in minutes with zero artificial fillers.',
    ingredients: 'Coriander seeds, Cumin seeds, Black peppercorns, Toor dal, Dried red chilies, Curry leaves, Turmeric, Asafoetida.',
    usage_tip: 'Add 1.5 tsp to mashed tomatoes, tamarind extract, and crushed garlic; bring just to a gentle froth.',
    spice_level: 'Medium',
    badge: 'Home Favorite',
    accent_color: '#B45309',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 90 },
      { label: '250g', price: 210 },
      { label: '500g', price: 395 }
    ],
    is_featured: 1,
    sort_order: 2
  },
  {
    slug: 'coriander-powder',
    name: 'Coriander Powder',
    subtitle: 'Pure Sun-Dried Dhania',
    category: 'Everyday Essentials',
    short_desc: 'Fragrant, citrus-warm single-origin coriander seeds lightly toasted and finely milled.',
    description:
      'Selected green-tinged coriander seeds are cleaned, gently sun-warmed, and milled fresh to preserve volatile essential oils. Adds natural body and subtle nutty sweetness to gravies, poriyals, and kurmas.',
    ingredients: '100% Pure Roasted Coriander Seeds (Dhania).',
    usage_tip: 'Use as a base thickener for vegetable kurmas, gravies, and stir-fries.',
    spice_level: 'Mild',
    badge: '100% Pure',
    accent_color: '#3A7D44',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 65 },
      { label: '250g', price: 150 },
      { label: '500g', price: 280 }
    ],
    is_featured: 0,
    sort_order: 3
  },
  {
    slug: 'chilli-powder',
    name: 'Chilli Powder',
    subtitle: 'Vibrant Sun-Dried Red Chilli',
    category: 'Everyday Essentials',
    short_desc: 'Naturally bright crimson heat from de-stemmed, sun-cured whole red chilies with zero dye.',
    description:
      'Hand-sorted whole red chilies are sun-dried and cold-ground without artificial color or added oil. Delivers clean, vibrant heat and natural ruby color to curries, fries, and pickles.',
    ingredients: '100% Pure Sun-Dried Red Chilies.',
    usage_tip: 'Adjust to heat preference in curries, marinades, and crispy potato or vazhakkai roasts.',
    spice_level: 'Bold',
    badge: 'Zero Added Color',
    accent_color: '#C8232C',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 75 },
      { label: '250g', price: 175 },
      { label: '500g', price: 330 }
    ],
    is_featured: 0,
    sort_order: 4
  },
  {
    slug: 'kulambu-milagai-thool',
    name: 'Kulambu Milagai Thool',
    subtitle: 'All-Purpose Tamil Gravy Masala',
    category: 'Everyday Essentials',
    short_desc: '14-spice heirloom blend for Kara Kulambu, Vatha Kulambu, Meen Kulambu, and daily poriyal.',
    description:
      'The true workhorse of a South Indian kitchen. Sun-dried chilies, coriander, turmeric, lentils, and whole spices are slow-roasted to perfection so you can whip up tangy kara kulambu or spicy roast veggies effortlessly.',
    ingredients: 'Dried red chilies, Coriander seeds, Turmeric, Toor dal, Chana dal, Urad dal, Cumin, Pepper, Fenugreek, Mustard seeds, Raw rice, Curry leaves.',
    usage_tip: 'Saute shallots, garlic, and tamarind pulp with 2 tbsp Kulambu Milagai Thool and sesame oil.',
    spice_level: 'Bold',
    badge: 'Signature Blend',
    accent_color: '#A91D22',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 90 },
      { label: '250g', price: 210 },
      { label: '500g', price: 400 }
    ],
    is_featured: 1,
    sort_order: 5
  },
  {
    slug: 'classic-idli-podi',
    name: 'Classic Idli Podi',
    subtitle: 'Coarse Roasted Chutney Powder',
    category: 'Idli Podi & Side Blends',
    short_desc: 'Crunchy golden-roasted urad dal, chana dal, sesame seeds, red chilies, and hing.',
    description:
      'Stone-textured for that irresistible nutty crunch on hot idlis and crispy dosas. Roasted in small batches so the lentils stay crisp and aromatic in every spoonful.',
    ingredients: 'Urad dal, Chana dal, Dried red chilies, White sesame seeds, Asafoetida (Hing), Curry leaves, Rock salt.',
    usage_tip: 'Mix 1 tbsp with warm cold-pressed sesame oil (nallennai) or melted ghee alongside hot idli or dosa.',
    spice_level: 'Medium',
    badge: 'Bestseller',
    accent_color: '#C2410C',
    image_url: '/images/idli-podi.jpg',
    weight_options: [
      { label: '100g', price: 85 },
      { label: '250g', price: 195 },
      { label: '500g', price: 375 }
    ],
    is_featured: 1,
    sort_order: 6
  },
  {
    slug: 'moringa-idli-podi',
    name: 'Moringa Idli Podi',
    subtitle: 'Shade-Dried Drumstick Leaf Podi',
    category: 'Idli Podi & Side Blends',
    short_desc: 'Iron-rich shade-dried moringa leaves blended with roasted lentils, garlic, and mild chilies.',
    description:
      'Nutritious meets delicious. Fresh moringa (murungai) leaves are carefully shade-dried to retain their emerald color and natural micronutrients, then blended with roasted dals and fragrant spices.',
    ingredients: 'Shade-dried Moringa leaves, Urad dal, Chana dal, Dried red chilies, Garlic, Cumin, Black pepper, Hing, Salt.',
    usage_tip: 'Serve with ghee over idli, dosa, or toss into hot steamed rice with a drizzle of gingelly oil.',
    spice_level: 'Mild',
    badge: 'Nutrient Rich',
    accent_color: '#2F6B3B',
    image_url: '/images/idli-podi.jpg',
    weight_options: [
      { label: '100g', price: 95 },
      { label: '250g', price: 220 },
      { label: '500g', price: 420 }
    ],
    is_featured: 1,
    sort_order: 7
  },
  {
    slug: 'karuppu-kavuni-kanji-mix',
    name: 'Karuppu Kavuni Kanji Mix',
    subtitle: 'Heritage Black Rice Porridge Mix',
    category: 'Health & Nutrition Mixes',
    short_desc: 'Antioxidant-rich roasted Karuppu Kavuni black rice with green gram, cumin, and almonds.',
    description:
      'Once reserved for royalty, Karuppu Kavuni (forbidden black rice) is soaked, dried, slow-roasted, and milled into a velvety kanji mix. Naturally rich in anthocyanins, fiber, and slow-release morning energy.',
    ingredients: 'Karuppu Kavuni black rice, Roasted green gram, Barley, Almonds, Cumin seeds, Dry ginger, Cardamom.',
    usage_tip: 'Whisk 2 tbsp in 250ml water without lumps, simmer 5 minutes, and enjoy savory with buttermilk or sweet with palm jaggery.',
    spice_level: 'Mild',
    badge: 'Heritage Superfood',
    accent_color: '#5B21B6',
    image_url: '/images/health-mixes.jpg',
    weight_options: [
      { label: '200g', price: 145 },
      { label: '500g', price: 330 }
    ],
    is_featured: 1,
    sort_order: 8
  },
  {
    slug: 'multi-grain-health-mix',
    name: 'Multi-Grain Health Mix',
    subtitle: 'Traditional Sathu Maavu (18+ Ingredients)',
    category: 'Health & Nutrition Mixes',
    short_desc: 'Wholesome sprouted millets, pulses, and nuts roasted for sustained energy across all ages.',
    description:
      'A nourishing family Sathu Maavu prepared from sprouted ragi, bajra, jowar, red rice, green gram, roasted chana, almonds, cashews, and aromatic cardamom. Zero refined sugar or maltodextrin.',
    ingredients: 'Ragi, Pearl millet (Kambu), Sorghum, Red rice, Green gram, Roasted Bengal gram, Horse gram, Peanuts, Almonds, Cashews, Cardamom, Dry ginger.',
    usage_tip: 'Cook 2 tbsp with milk or water for 4-5 minutes; sweeten gently with country sugar or jaggery.',
    spice_level: 'Mild',
    badge: 'Family Essential',
    accent_color: '#854D0E',
    image_url: '/images/health-mixes.jpg',
    weight_options: [
      { label: '250g', price: 140 },
      { label: '500g', price: 265 },
      { label: '1kg', price: 510 }
    ],
    is_featured: 0,
    sort_order: 9
  },
  {
    slug: 'multi-grain-milk-mix',
    name: 'Multi-Grain Milk Mix',
    subtitle: 'Instant Creamy Millet & Nut Drink',
    category: 'Health & Nutrition Mixes',
    short_desc: 'Silky roasted grains blended with almonds, pistachios, saffron, and cardamom for warm or chilled milk.',
    description:
      'Finely micro-milled for effortless mixing into hot or cold milk. Combines wholesome roasted millets and pulses with premium nuts and real cardamom for a delicious, filling beverage for kids and adults alike.',
    ingredients: 'Roasted Ragi, Wheat germ, Oats, Green gram, Almonds, Cashews, Pistachios, Cardamom, Saffron strands.',
    usage_tip: 'Stir 2 tsp into a warm cup of milk, simmer for 2 minutes or shake well in chilled milk.',
    spice_level: 'Mild',
    badge: 'Kid Approved',
    accent_color: '#B45309',
    image_url: '/images/health-mixes.jpg',
    weight_options: [
      { label: '200g', price: 155 },
      { label: '400g', price: 295 }
    ],
    is_featured: 0,
    sort_order: 10
  },
  {
    slug: 'immunity-milk-mix',
    name: 'Immunity Milk Mix',
    subtitle: 'Golden Turmeric, Pepper & Ashwagandha',
    category: 'Health & Nutrition Mixes',
    short_desc: 'High-curcumin Lakadong-style turmeric, black pepper, tulsi, dry ginger, and crushed nuts.',
    description:
      'Our modern take on traditional Manjal Paal (golden milk). Black pepper enhances curcumin absorption while soothing tulsi, nutmeg, cardamom, and almonds turn your bedtime cup into a restorative ritual.',
    ingredients: 'High-curcumin Turmeric, Crushed Almonds, Cashews, Black pepper, Dry ginger (Sukku), Tulsi, Cardamom, Cinnamon, Nutmeg.',
    usage_tip: 'Simmer 1.5 tsp in 200ml warm dairy or almond milk before bedtime; add honey or jaggery to taste.',
    spice_level: 'Mild',
    badge: 'Immunity Booster',
    accent_color: '#CA8A04',
    image_url: '/images/health-mixes.jpg',
    weight_options: [
      { label: '150g', price: 150 },
      { label: '300g', price: 285 }
    ],
    is_featured: 1,
    sort_order: 11
  },
  {
    slug: 'curry-powder',
    name: 'Curry Powder',
    subtitle: 'Aromatic Everyday Curry Masala',
    category: 'Signature Curry & Feast Masalas',
    short_desc: 'Balanced golden blend of coriander, cumin, turmeric, fennel, and warm whole spices.',
    description:
      'A versatile, deeply aromatic curry masala designed for both vegetarian gravies and coastal or homestyle curries. Delivers mellow warmth without overpowering delicate ingredients.',
    ingredients: 'Coriander seeds, Cumin, Fennel, Turmeric, Dried red chilies, Black pepper, Cinnamon, Cloves, Curry leaves.',
    usage_tip: 'Saute onions and tomatoes with 1.5 tbsp Curry Powder before adding vegetables, chickpeas, or coconut milk.',
    spice_level: 'Medium',
    badge: 'Versatile',
    accent_color: '#D97706',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 85 },
      { label: '250g', price: 195 },
      { label: '500g', price: 370 }
    ],
    is_featured: 0,
    sort_order: 12
  },
  {
    slug: 'chicken-masala',
    name: 'Chicken Masala',
    subtitle: 'Chettinad & Homestyle Roast Blend',
    category: 'Signature Curry & Feast Masalas',
    short_desc: 'Roasted fennel, star anise, stone flower, Kashmiri chili, and pepper for juicy chicken curries.',
    description:
      'Formulated to coat and tenderize while building a glossy, deeply savory masala gravy. Combines Southern aromatics like kalpasi (stone flower) and fennel with warm garam spices.',
    ingredients: 'Coriander seeds, Kashmiri red chilies, Fennel seeds, Cumin, Black pepper, Cinnamon, Cloves, Cardamom, Star anise, Kalpasi, Turmeric.',
    usage_tip: 'Marinate chicken with curd, ginger-garlic paste, and 2 tbsp Chicken Masala, then slow-cook with caramelized onions.',
    spice_level: 'Bold',
    badge: "Chef's Pick",
    accent_color: '#B91C1C',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 95 },
      { label: '250g', price: 225 },
      { label: '500g', price: 425 }
    ],
    is_featured: 1,
    sort_order: 13
  },
  {
    slug: 'biryani-masala',
    name: 'Biryani Masala',
    subtitle: 'Royal Dum Aroma Spice Blend',
    category: 'Signature Curry & Feast Masalas',
    short_desc: 'Fragrant green cardamom, mace, nutmeg, bay leaf, shahi jeera, and rose-kissed whole spices.',
    description:
      'Slow-roasted whole spices ground coarse enough to infuse every grain of basmati or seeraga samba rice during dum cooking. Rich, floral, and unforgettable.',
    ingredients: 'Shahi jeera, Green cardamom, Black cardamom, Cloves, Cinnamon, Star anise, Mace, Nutmeg, Bay leaf, Fennel, Black pepper, Dried rose petals.',
    usage_tip: 'Add 1.5 tbsp per 500g rice while sauteing onions, mint, and curd before sealing for dum.',
    spice_level: 'Medium',
    badge: 'Festive Favorite',
    accent_color: '#9A3412',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 110 },
      { label: '250g', price: 260 },
      { label: '500g', price: 490 }
    ],
    is_featured: 1,
    sort_order: 14
  },
  {
    slug: 'mutton-masala',
    name: 'Mutton Masala',
    subtitle: 'Slow-Simmered Rich Gravy Blend',
    category: 'Signature Curry & Feast Masalas',
    short_desc: 'Deeply toasted black pepper, nutmeg, poppy-rich warm spices, and chilies for succulent mutton.',
    description:
      'Built to stand up to slow-braised mutton curry and chukka. Bold black peppercorn, cinnamon, cloves, and toasted coriander create an authentic restaurant-style depth right at home.',
    ingredients: 'Coriander seeds, Dried red chilies, Black pepper, Cumin, Fennel, Cinnamon, Cloves, Cardamom, Nutmeg, Bay leaf, Dry ginger, Turmeric.',
    usage_tip: 'Pressure-cook or slow-braise mutton with shallots, ginger-garlic, and 2.5 tbsp Mutton Masala until tender.',
    spice_level: 'Bold',
    badge: 'Rich & Robust',
    accent_color: '#7C2D12',
    image_url: '/images/hero-spices.jpg',
    weight_options: [
      { label: '100g', price: 105 },
      { label: '250g', price: 245 },
      { label: '500g', price: 470 }
    ],
    is_featured: 0,
    sort_order: 15
  }
];

function seedDatabase() {
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (existingCount === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, name, subtitle, category, short_desc, description,
        ingredients, usage_tip, spice_level, badge, accent_color,
        image_url, weight_options, is_featured, in_stock, sort_order
      ) VALUES (
        @slug, @name, @subtitle, @category, @short_desc, @description,
        @ingredients, @usage_tip, @spice_level, @badge, @accent_color,
        @image_url, @weight_options, @is_featured, 1, @sort_order
      )
    `);

    db.exec('BEGIN');
    try {
      for (const product of PRODUCTS) {
        insertProduct.run({
          ...product,
          weight_options: JSON.stringify(product.weight_options)
        });
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  if (orderCount === 0) {
    db.exec('BEGIN');
    try {
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          order_code, customer_name, phone, email, address, city, pincode,
          delivery_type, payment_method, notes, subtotal, delivery_fee, total, status
        ) VALUES (
          @order_code, @customer_name, @phone, @email, @address, @city, @pincode,
          @delivery_type, @payment_method, @notes, @subtotal, @delivery_fee, @total, @status
        )
      `);

      const firstOrder = insertOrder.run({
        order_code: 'TT-2026-1001',
        customer_name: 'Meenakshi Sundaram',
        phone: '98401 11223',
        email: 'meenakshi@example.com',
        address: '24 Temple Car Street, Mylapore',
        city: 'Chennai',
        pincode: '600004',
        delivery_type: 'Standard Delivery',
        payment_method: 'UPI on Delivery',
        notes: 'Freshly packed batch please',
        subtotal: 525,
        delivery_fee: 0,
        total: 525,
        status: 'Dispatched'
      });

      const sambar = db.prepare('SELECT id, name FROM products WHERE slug = ?').get('sambar-powder');
      const kanji = db.prepare('SELECT id, name FROM products WHERE slug = ?').get('karuppu-kavuni-kanji-mix');

      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, pack_size, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      insertItem.run(firstOrder.lastInsertRowid, sambar.id, sambar.name, '250g', 195, 1, 195);
      insertItem.run(firstOrder.lastInsertRowid, kanji.id, kanji.name, '500g', 330, 1, 330);

      const secondOrder = insertOrder.run({
        order_code: 'TT-2026-1002',
        customer_name: 'Karthik Rajan',
        phone: '99449 55110',
        email: '',
        address: '112 Cross Cut Road, Gandhipuram',
        city: 'Coimbatore',
        pincode: '641012',
        delivery_type: 'Express Local',
        payment_method: 'Cash on Delivery',
        notes: 'Call before delivery',
        subtotal: 440,
        delivery_fee: 49,
        total: 489,
        status: 'Roasting & Grinding'
      });

      const biryani = db.prepare('SELECT id, name FROM products WHERE slug = ?').get('biryani-masala');
      const moringa = db.prepare('SELECT id, name FROM products WHERE slug = ?').get('moringa-idli-podi');
      insertItem.run(secondOrder.lastInsertRowid, biryani.id, biryani.name, '100g', 110, 2, 220);
      insertItem.run(secondOrder.lastInsertRowid, moringa.id, moringa.name, '250g', 220, 1, 220);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}

module.exports = { seedDatabase, PRODUCTS };
