/* ================================================================
   Mang Inasar – Customer App JS (No PHP, localStorage only)
   ================================================================ */
$(function () {

  /* ── Cart State ────────────────────────────────────────── */
  let cart = JSON.parse(localStorage.getItem('mi_cart') || '[]');

  /* ── Toast ─────────────────────────────────────────────── */
  function toast(msg, type = 'success') {
    const t = $('<div class="toast ' + type + '">').text(msg).appendTo('.toast-wrap');
    setTimeout(() => t.addClass('show'), 10);
    setTimeout(() => { t.removeClass('show'); setTimeout(() => t.remove(), 400); }, 3000);
  }

  /* ── Cart helpers ──────────────────────────────────────── */
  const saveCart = () => localStorage.setItem('mi_cart', JSON.stringify(cart));
  const cartTotal = () => cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);

  function addToCart(item) {
    const ex = cart.find(c => c.id === item.id);
    ex ? ex.qty++ : cart.push({ ...item, qty: 1 });
    saveCart(); updateBadge(); renderCart();
    toast('🔥 ' + item.name + ' added!');
  }

  function removeFromCart(id) { cart = cart.filter(c => c.id !== id); saveCart(); updateBadge(); renderCart(); }

  function changeQty(id, d) {
    const it = cart.find(c => c.id === id);
    if (!it) return;
    it.qty += d;
    if (it.qty < 1) { removeFromCart(id); return; }
    saveCart(); updateBadge(); renderCart();
  }

  function updateBadge() { $('.cart-count').text(cartCount()); }

  /* ── Cart Render ───────────────────────────────────────── */
  function renderCart() {
    if (!cart.length) {
      $('.cart-body').html('<div class="cart-empty-msg"><span class="big-icon">🛒</span><p style="font-weight:700">Your cart is empty</p><p style="font-size:.82rem;margin-top:6px;opacity:.6">Browse the menu and add your favorites!</p></div>');
      $('.cart-foot').hide(); return;
    }
    $('.cart-foot').show();
    let html = '';
    cart.forEach(it => {
      const imgHtml = it.image
        ? `<img src="images/food/${it.image}" alt="${esc(it.name)}" onerror="this.parentElement.innerHTML='🍽️'">`
        : '🍽️';
      html += `<div class="cart-item">
        <div class="ci-img">${imgHtml}</div>
        <div class="ci-info">
          <div class="ci-name">${esc(it.name)}</div>
          <div class="ci-price">₱${(it.price * it.qty).toFixed(2)}</div>
          <div class="qty-row">
            <button class="qty-btn" data-action="dec" data-id="${it.id}">−</button>
            <span class="qty-n">${it.qty}</span>
            <button class="qty-btn" data-action="inc" data-id="${it.id}">+</button>
          </div>
        </div>
        <button class="ci-del" data-id="${it.id}" title="Remove">✕</button>
      </div>`;
    });
    $('.cart-body').html(html);

    const sub = cartTotal(), del = 50, tot = sub + del;
    $('.cart-subtotal').text('₱' + sub.toFixed(2));
    $('.cart-delivery').text('₱50.00');
    $('.cart-grand').text('₱' + tot.toFixed(2));
  }

  /* ── Cart Events ───────────────────────────────────────── */
  $(document).on('click', '.qty-btn', function () {
    changeQty(+$(this).data('id'), $(this).data('action') === 'inc' ? 1 : -1);
  });
  $(document).on('click', '.ci-del', function () { removeFromCart(+$(this).data('id')); });

  const openCart  = () => { $('.cart-overlay,.cart-sidebar').addClass('open'); $('body').css('overflow','hidden'); };
  const closeCart = () => { $('.cart-overlay,.cart-sidebar').removeClass('open'); $('body').css('overflow',''); };

  $(document).on('click', '.cart-btn', openCart);
  $(document).on('click', '.cart-x', closeCart);
  $(document).on('click', '.cart-overlay', function (e) { if ($(e.target).is('.cart-overlay')) closeCart(); });

  /* ── Load Menu ─────────────────────────────────────────── */
  function loadMenu() {
    const cats = DB.getCategories();
    buildTabs(cats);
    renderAll(cats);
  }

  function buildTabs(cats) {
    let html = '<button class="cat-tab active" data-cat="0">🍽️ All</button>';
    cats.forEach(c => {
      html += `<button class="cat-tab" data-cat="${c.id}">${c.emoji || '🍴'} ${esc(c.name)}</button>`;
    });
    $('#cat-tabs').html(html);
  }

  $(document).on('click', '.cat-tab', function () {
    $('.cat-tab').removeClass('active');
    $(this).addClass('active');
    const catId = +$(this).data('cat');
    const cats  = catId === 0 ? DB.getCategories() : DB.getCategories().filter(c => c.id === catId);
    renderAll(cats);
  });

  function renderAll(cats) {
    let html = '';
    cats.forEach(cat => {
      const items = DB.getMenuItems(cat.id);
      if (!items.length) return;
      html += `<div class="menu-cat-block fade-in" id="cat-${cat.id}">
        <div style="margin-bottom:18px">
          <div class="section-label">${cat.emoji || '🍴'} ${esc(cat.name)}</div>
          <h3 class="section-title">${esc(cat.name)}</h3>
          ${cat.description ? `<p class="section-sub">${esc(cat.description)}</p>` : ''}
        </div>
        <div class="food-grid">${items.map(it => foodCard(it, cat.name)).join('')}</div>
      </div>`;
    });
    if (!html) html = '<p style="text-align:center;padding:40px;color:var(--muted)">No items available.</p>';
    $('#menu-grid').html(html);
    initFadeIn();
  }

  function foodCard(item, catName = '') {
    const imgHtml = item.image
      ? `<img src="images/food/${item.image}" alt="${esc(item.name)}" onerror="this.parentElement.innerHTML='<div class=\\'emoji-placeholder\\'>🍽️<span>Food Photo</span></div>'">`
      : `<div class="emoji-placeholder">🍽️<span>Food Photo</span></div>`;

    return `<div class="food-card fade-in">
      <div class="food-card-img-wrap">
        ${imgHtml}
        ${item.is_featured ? '<span class="food-badge">⭐ Popular</span>' : ''}
      </div>
      <div class="food-card-body">
        <div class="food-cat">${esc(catName)}</div>
        <div class="food-name">${esc(item.name)}</div>
        <div class="food-desc">${esc(item.description || '')}</div>
        <div class="food-footer">
          <span class="food-price">₱${parseFloat(item.price).toFixed(2)}</span>
          <button class="add-btn"
            data-id="${item.id}"
            data-name="${esc(item.name)}"
            data-price="${item.price}"
            data-image="${item.image || ''}">
            + Add
          </button>
        </div>
      </div>
    </div>`;
  }

  $(document).on('click', '.add-btn', function (e) {
    e.stopPropagation();
    const $b = $(this);
    addToCart({ id: +$b.data('id'), name: $b.data('name'), price: +$b.data('price'), image: $b.data('image') || '' });
    $b.addClass('added').text('✓ Added!');
    setTimeout(() => $b.removeClass('added').text('+ Add'), 1200);
  });

  /* ── Featured ──────────────────────────────────────────── */
  function loadFeatured() {
    const items = DB.getFeatured();
    if (!items.length) { $('#featured-band').hide(); return; }
    const cats = DB.getCategories();
    const catMap = {};
    cats.forEach(c => catMap[c.id] = c.name);
    $('#featured-grid').html(items.map(it => foodCard(it, catMap[it.category_id] || '')).join(''));
    initFadeIn();
  }

  /* ── Checkout ──────────────────────────────────────────── */
  let selPayment = 'cash';

  $(document).on('click', '.checkout-btn', function () {
    if (!cart.length) { toast('Cart is empty!', 'error'); return; }
    closeCart(); buildCheckoutSummary(); openModal('#checkout-modal');
  });

  function buildCheckoutSummary() {
    let items = '';
    cart.forEach(it => {
      items += `<div class="os-item"><span><b>${it.qty}×</b> ${esc(it.name)}</span><span>₱${(it.price * it.qty).toFixed(2)}</span></div>`;
    });
    const sub = cartTotal(), del = 50, tot = sub + del;
    $('#co-items').html(items);
    $('#co-sub').text('₱' + sub.toFixed(2));
    $('#co-del').text('₱50.00');
    $('#co-tot').text('₱' + tot.toFixed(2));
  }

  $(document).on('click', '.pay-opt', function () {
    $('.pay-opt').removeClass('sel'); $(this).addClass('sel');
    selPayment = $(this).data('method');
  });

  $(document).on('click', '#place-order-btn', placeOrder);

  function placeOrder() {
    const name    = $('#co-name').val().trim();
    const phone   = $('#co-phone').val().trim();
    const address = $('#co-address').val().trim();
    const email   = $('#co-email').val().trim();
    const notes   = $('#co-notes').val().trim();

    if (!name || !phone || !address) {
      toast('Please fill in Name, Phone & Address', 'error'); return;
    }

    const order = DB.placeOrder({
      customer_name: name, customer_phone: phone,
      customer_email: email, customer_address: address,
      delivery_notes: notes, payment_method: selPayment
    }, cart);

    cart = []; saveCart(); updateBadge(); renderCart();
    closeModal('#checkout-modal');
    showSuccess(order.order_number, order.total_amount);
  }

  function showSuccess(num, total) {
    $('#suc-num').text(num);
    $('#suc-total').text('₱' + parseFloat(total).toFixed(2));
    openModal('#success-modal');
  }

  $('#track-from-success').on('click', function () {
    const num = $('#suc-num').text();
    closeModal('#success-modal');
    $('#track-input').val(num);
    $('html,body').animate({ scrollTop: $('.track-section').offset().top - 76 }, 600);
    doTrack(num);
  });

  /* ── Tracking ──────────────────────────────────────────── */
  const STATUS_STEPS  = ['pending','confirmed','preparing','out_for_delivery','delivered'];
  const STATUS_LABELS = ['Order Placed','Confirmed','Preparing','On the Way','Delivered'];
  const STATUS_ICONS  = ['📋','✅','👨‍🍳','🛵','🏠'];

  $('#track-btn').on('click', function () { doTrack($('#track-input').val().trim().toUpperCase()); });
  $('#track-input').on('keypress', function (e) { if (e.key === 'Enter') $('#track-btn').click(); });

  function doTrack(num) {
    if (!num) { toast('Enter an order number', 'error'); return; }
    const order = DB.getOrderByNumber(num);
    if (!order) { $('#track-result').html('<p style="text-align:center;color:var(--flame);padding:24px;font-weight:700">Order not found. Check the number and try again.</p>'); return; }
    renderTrack(order);
  }

  function renderTrack(o) {
    const stepIdx = STATUS_STEPS.indexOf(o.status);
    let steps = '';
    STATUS_STEPS.forEach((s, i) => {
      const cls = i < stepIdx ? 'done' : (i === stepIdx ? 'active' : '');
      steps += `<div class="sstep ${cls}">
        <div class="sstep-dot">${i <= stepIdx ? STATUS_ICONS[i] : ''}</div>
        <div class="sstep-label">${STATUS_LABELS[i]}</div>
      </div>`;
    });

    let itemsHtml = (o.items || []).map(it =>
      `<div class="os-item"><span><b>${it.qty}×</b> ${esc(it.name)}</span><span>₱${parseFloat(it.subtotal).toFixed(2)}</span></div>`
    ).join('');

    $('#track-result').html(`
      <div class="track-box fade-in vis">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <h3 style="font-size:1.05rem">Order <span style="color:var(--flame)">${esc(o.order_number)}</span></h3>
          <span class="badge badge-${o.status}">${o.status.replace('_',' ')}</span>
        </div>
        <p style="font-size:.8rem;color:var(--muted);margin-bottom:6px">${esc(o.customer_name)} · ${esc(o.customer_phone)}</p>
        <div class="status-steps">${steps}</div>
        <p style="font-size:.76rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Items</p>
        ${itemsHtml}
        <div style="margin-top:12px;border-top:2px solid #f5ede3;padding-top:10px">
          <div class="os-row"><span>Subtotal</span><span>₱${parseFloat(o.subtotal).toFixed(2)}</span></div>
          <div class="os-row"><span>Delivery</span><span>₱${parseFloat(o.delivery_fee).toFixed(2)}</span></div>
          <div class="os-row grand"><span>Total</span><span>₱${parseFloat(o.total_amount).toFixed(2)}</span></div>
        </div>
        ${o.status === 'cancelled' ? '<div style="background:#fff5f5;border:1px solid #ffccc7;border-radius:8px;padding:11px;margin-top:14px;text-align:center;font-size:.83rem;color:#c0392b">This order has been cancelled.</div>' : ''}
      </div>`);
  }

  /* ── Modal helpers ─────────────────────────────────────── */
  const openModal  = sel => { $(sel).addClass('open'); $('body').css('overflow','hidden'); };
  const closeModal = sel => { $(sel).removeClass('open'); $('body').css('overflow',''); };

  $(document).on('click', '.modal-overlay', function (e) { if ($(e.target).is('.modal-overlay')) closeModal('.modal-overlay'); });
  $(document).on('click', '.modal-x', function () { closeModal('.modal-overlay'); });

  /* ── Scroll links ──────────────────────────────────────── */
  $(document).on('click', '.scroll-to', function (e) {
    e.preventDefault();
    const t = $($(this).attr('href'));
    if (t.length) $('html,body').animate({ scrollTop: t.offset().top - 72 }, 580);
  });

  /* ── Fade-in ────────────────────────────────────────────── */
  function initFadeIn() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { $(en.target).addClass('vis'); obs.unobserve(en.target); } });
    }, { threshold: 0.09 });
    document.querySelectorAll('.fade-in:not(.vis)').forEach(el => obs.observe(el));
  }
  $(window).on('scroll', () => {
    document.querySelectorAll('.fade-in:not(.vis)').forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight - 50) $(el).addClass('vis');
    });
  });

  /* ── Escape ─────────────────────────────────────────────── */
  function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ── Init ───────────────────────────────────────────────── */
  updateBadge(); renderCart(); loadFeatured(); loadMenu(); initFadeIn();
});
