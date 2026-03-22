/* ================================================================
   Mang Inasar – localStorage Database Engine
   All data lives in the browser. No server needed.
   ================================================================ */

const DB = {

  /* ── Keys ──────────────────────────────────────────────── */
  KEYS: {
    categories : 'mi_categories',
    menuItems  : 'mi_menu_items',
    orders     : 'mi_orders',
    customers  : 'mi_customers',
    payments   : 'mi_payments',
    users      : 'mi_users',
    orderItems : 'mi_order_items',
    settings   : 'mi_settings',
  },

  /* ── Generic helpers ───────────────────────────────────── */
  _get(key)       { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } },
  _set(key, data) { localStorage.setItem(key, JSON.stringify(data)); },
  _nextId(arr)    { return arr.length ? Math.max(...arr.map(r => r.id || 0)) + 1 : 1; },

  /* ── Categories ────────────────────────────────────────── */
  getCategories()       { return this._get(this.KEYS.categories).filter(c => c.is_active !== false); },
  getAllCategories()     { return this._get(this.KEYS.categories); },
  addCategory(data)     {
    const cats = this._get(this.KEYS.categories);
    const cat  = { id: this._nextId(cats), is_active: true, display_order: cats.length, created_at: new Date().toISOString(), ...data };
    cats.push(cat); this._set(this.KEYS.categories, cats); return cat;
  },
  updateCategory(id, data) {
    const cats = this._get(this.KEYS.categories);
    const i    = cats.findIndex(c => c.id === id);
    if (i > -1) { cats[i] = { ...cats[i], ...data }; this._set(this.KEYS.categories, cats); }
  },

  /* ── Menu Items ────────────────────────────────────────── */
  getMenuItems(catId = null) {
    let items = this._get(this.KEYS.menuItems).filter(i => i.is_available !== false);
    if (catId) items = items.filter(i => i.category_id === catId);
    return items;
  },
  getAllMenuItems() { return this._get(this.KEYS.menuItems); },
  getFeatured()    { return this._get(this.KEYS.menuItems).filter(i => i.is_featured && i.is_available !== false).slice(0, 8); },
  getMenuItem(id)  { return this._get(this.KEYS.menuItems).find(i => i.id === id) || null; },
  addMenuItem(data) {
    const items = this._get(this.KEYS.menuItems);
    const item  = { id: this._nextId(items), is_available: true, is_featured: false, created_at: new Date().toISOString(), ...data };
    items.push(item); this._set(this.KEYS.menuItems, items); return item;
  },
  updateMenuItem(id, data) {
    const items = this._get(this.KEYS.menuItems);
    const i     = items.findIndex(m => m.id === id);
    if (i > -1) { items[i] = { ...items[i], ...data }; this._set(this.KEYS.menuItems, items); return items[i]; }
  },
  deleteMenuItem(id) {
    const items = this._get(this.KEYS.menuItems).filter(m => m.id !== id);
    this._set(this.KEYS.menuItems, items);
  },

  /* ── Orders ────────────────────────────────────────────── */
  getOrders(status = null) {
    let orders = this._get(this.KEYS.orders).sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    if (status) orders = orders.filter(o => o.status === status);
    return orders;
  },
  getOrder(id)          { return this._get(this.KEYS.orders).find(o => o.id === id) || null; },
  getOrderByNumber(num) { return this._get(this.KEYS.orders).find(o => o.order_number === num) || null; },
  placeOrder(orderData, cartItems) {
    const orders   = this._get(this.KEYS.orders);
    const orderNum = 'MI-' + Math.random().toString(36).substring(2,10).toUpperCase();
    const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const delivery = 50;
    const total    = subtotal + delivery;

    const order = {
      id: this._nextId(orders),
      order_number: orderNum,
      ...orderData,
      subtotal,
      delivery_fee: delivery,
      total_amount: total,
      status: 'pending',
      payment_status: orderData.payment_method !== 'cash' ? 'paid' : 'unpaid',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      items: cartItems.map(ci => ({
        id: ci.id,
        name: ci.name,
        price: ci.price,
        qty: ci.qty,
        image: ci.image || '',
        subtotal: ci.price * ci.qty
      }))
    };

    orders.push(order);
    this._set(this.KEYS.orders, orders);

    // Upsert customer
    this._upsertCustomer({
      name: orderData.customer_name,
      phone: orderData.customer_phone,
      email: orderData.customer_email || '',
      address: orderData.customer_address
    }, order.id, total);

    return order;
  },
  updateOrderStatus(id, status) {
    const orders = this._get(this.KEYS.orders);
    const i      = orders.findIndex(o => o.id === id);
    if (i > -1) {
      orders[i].status     = status;
      orders[i].updated_at = new Date().toISOString();
      if (status === 'delivered') orders[i].payment_status = 'paid';
      this._set(this.KEYS.orders, orders);
      return orders[i];
    }
  },

  /* ── Customers ─────────────────────────────────────────── */
  getCustomers() { return this._get(this.KEYS.customers); },
  _upsertCustomer(data, orderId, amount) {
    const custs = this._get(this.KEYS.customers);
    const idx   = custs.findIndex(c => c.phone === data.phone);
    if (idx > -1) {
      custs[idx].total_orders = (custs[idx].total_orders || 0) + 1;
      custs[idx].total_spent  = (custs[idx].total_spent  || 0) + amount;
      custs[idx].address      = data.address;
    } else {
      custs.push({
        id: this._nextId(custs),
        full_name: data.name, phone: data.phone,
        email: data.email, address: data.address,
        total_orders: 1, total_spent: amount,
        created_at: new Date().toISOString()
      });
    }
    this._set(this.KEYS.customers, custs);
  },

  /* ── Users (admin) ─────────────────────────────────────── */
  getUser(username) { return this._get(this.KEYS.users).find(u => u.username === username) || null; },
  validateUser(username, password) {
    const u = this.getUser(username);
    return u && u.password === password ? u : null;
  },

  /* ── Stats ─────────────────────────────────────────────── */
  getStats() {
    const orders    = this._get(this.KEYS.orders);
    const today     = new Date().toDateString();
    const todayOrds = orders.filter(o => new Date(o.created_at).toDateString() === today);
    return {
      total_orders:    orders.length,
      pending_orders:  orders.filter(o => o.status === 'pending').length,
      todays_orders:   todayOrds.length,
      todays_revenue:  todayOrds.filter(o => o.status !== 'cancelled').reduce((s,o) => s + o.total_amount, 0),
      total_items:     this._get(this.KEYS.menuItems).length,
      total_customers: this._get(this.KEYS.customers).length
    };
  },

  /* ── Seed data (runs once) ─────────────────────────────── */
  seed() {
    if (localStorage.getItem('mi_seeded')) return;

    // Admin user
    this._set(this.KEYS.users, [{
      id: 1, username: 'manginasar', password: 'nakakaasar123',
      full_name: 'Administrator', role: 'admin'
    }]);

    // Categories
    const cats = [
      { name: 'Inasal Classics',   description: 'Signature grilled chicken inasal and pork skewers', emoji: '🔥' },
      { name: 'Rice Meals',        description: 'Hearty rice meals for any time of day',              emoji: '🍚' },
      { name: 'Soups & Sinigang',  description: 'Comforting soups and sour broths',                  emoji: '🍲' },
      { name: 'Snacks & Pulutan',  description: 'Crispy bites and share plates',                     emoji: '🥩' },
      { name: 'Drinks',            description: 'Refreshing beverages and fruit juices',              emoji: '🥤' },
      { name: 'Desserts',          description: 'Sweet endings to your meal',                        emoji: '🍮' },
    ];
    const savedCats = [];
    cats.forEach((c,i) => savedCats.push(this.addCategory({ ...c, display_order: i+1 })));

    // Menu items
    const items = [
      { category_id: savedCats[0].id, name: 'Chicken Inasal Paa',       description: 'Grilled chicken leg marinated in our secret blend of spices, served with garlic rice and atchara',       price: 185, is_featured: true  },
      { category_id: savedCats[0].id, name: 'Chicken Inasal Pecho',     description: 'Grilled chicken breast, tender and juicy, perfect with unlimited rice',                                  price: 175, is_featured: true  },
      { category_id: savedCats[0].id, name: 'BBQ Pork Skewers (3pcs)', description: 'Three sticks of succulent pork barbecue grilled to perfection',                                           price: 120, is_featured: false },
      { category_id: savedCats[0].id, name: 'Liempo Inasal',            description: 'Marinated pork belly, slow-grilled for that smoky, charred flavor',                                      price: 220, is_featured: true  },
      { category_id: savedCats[1].id, name: 'Garlic Fried Rice',        description: 'Fragrant garlic fried rice, a perfect companion to any dish',                                            price: 65,  is_featured: false },
      { category_id: savedCats[1].id, name: 'Pork Adobo Rice Bowl',    description: 'Braised pork adobo served over steamed rice with egg',                                                   price: 145, is_featured: false },
      { category_id: savedCats[2].id, name: 'Sinigang na Baboy',        description: 'Classic tamarind-based sour soup with tender pork ribs and fresh vegetables',                           price: 195, is_featured: true  },
      { category_id: savedCats[2].id, name: 'Bulalo',                   description: 'Slow-cooked beef shank soup with marrow, corn, and vegetables',                                         price: 280, is_featured: true  },
      { category_id: savedCats[2].id, name: 'Nilaga',                   description: 'Comforting boiled pork soup with potato and cabbage',                                                   price: 175, is_featured: false },
      { category_id: savedCats[3].id, name: 'Crispy Pata',              description: 'Deep-fried pork knuckle, crispy on the outside, tender inside',                                        price: 395, is_featured: true  },
      { category_id: savedCats[3].id, name: 'Chicharon Bulaklak',      description: 'Crispy deep-fried pork mesentery, a classic Filipino pulutan',                                          price: 180, is_featured: false },
      { category_id: savedCats[3].id, name: 'Calamares',               description: 'Lightly battered squid rings, served with garlic aioli',                                               price: 165, is_featured: false },
      { category_id: savedCats[4].id, name: 'Calamansi Juice',         description: 'Fresh-squeezed calamansi with a hint of sweetness',                                                    price: 55,  is_featured: false },
      { category_id: savedCats[4].id, name: 'Buko Juice',              description: 'Fresh coconut water straight from young coconuts',                                                      price: 65,  is_featured: false },
      { category_id: savedCats[4].id, name: 'Sago at Gulaman',         description: 'Sweet and refreshing brown sugar drink with tapioca and jelly',                                        price: 55,  is_featured: false },
      { category_id: savedCats[4].id, name: 'Softdrinks (can)',        description: 'Coke, Sprite, Royal — your choice',                                                                     price: 40,  is_featured: false },
      { category_id: savedCats[5].id, name: 'Leche Flan',              description: 'Classic Filipino custard with a golden caramel top',                                                   price: 85,  is_featured: false },
      { category_id: savedCats[5].id, name: 'Halo-Halo',               description: 'The ultimate Filipino shaved ice dessert with mixed toppings',                                         price: 110, is_featured: true  },
      { category_id: savedCats[5].id, name: 'Turon with Langka',       description: 'Crispy banana and jackfruit spring rolls with caramel drizzle',                                        price: 65,  is_featured: false },
    ];
    items.forEach(it => this.addMenuItem(it));

    localStorage.setItem('mi_seeded', '1');
    console.log('✅ Mang Inasar database seeded!');
  }
};

// Auto-seed on first load
DB.seed();
