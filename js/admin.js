/* ================================================================
   Mang Inasar – Admin JS (No PHP, localStorage only)
   ================================================================ */
$(function () {

  /* ── Toast ─────────────────────────────────────────────── */
  function toast(msg, ok = true) {
    const t = $(`<div class="at ${ok ? 'ok' : ''}">`).text(msg).appendTo('.admin-toasts');
    setTimeout(() => t.addClass('show'), 10);
    setTimeout(() => { t.removeClass('show'); setTimeout(() => t.remove(), 400); }, 3000);
  }

  /* ── Auth ───────────────────────────────────────────────── */
  const session = JSON.parse(sessionStorage.getItem('mi_admin') || 'null');

  if (session) {
    showAdmin(session);
  } else {
    $('#admin-login').show();
    $('#admin-app').hide();
  }

  $('#login-form').on('submit', function (e) {
    e.preventDefault();
    const user = DB.validateUser($('#lu').val().trim(), $('#lp').val().trim());
    if (!user) { $('#login-err').text('Invalid username or password').show(); return; }
    sessionStorage.setItem('mi_admin', JSON.stringify({ id: user.id, name: user.full_name, role: user.role }));
    showAdmin(user);
  });

  $('#lp').on('keypress', function (e) { if (e.key === 'Enter') $('#login-form').submit(); });

  function showAdmin(user) {
    $('#admin-login').hide();
    $('#admin-app').show();
    $('#auser-name').text(user.full_name || user.name || 'Admin');
    $('#aavatar').text((user.full_name || user.name || 'A').charAt(0).toUpperCase());
    navigateTo('dashboard');
  }

  $('#logout-btn').on('click', function () {
    sessionStorage.removeItem('mi_admin');
    location.reload();
  });

  /* ── Navigation ─────────────────────────────────────────── */
  const PAGE_TITLES = { dashboard: 'Dashboard', orders: 'Orders', menu: 'Menu Items', customers: 'Customers' };

  $(document).on('click', '.anav-link[data-page]', function () {
    $('.anav-link').removeClass('active');
    $(this).addClass('active');
    navigateTo($(this).data('page'));
  });

  function navigateTo(page) {
    $('#page-title').text(PAGE_TITLES[page] || 'Dashboard');
    ({ dashboard: renderDashboard, orders: renderOrders, menu: renderMenu, customers: renderCustomers }[page] || renderDashboard)();
  }

  /* ── Dashboard ──────────────────────────────────────────── */
  function renderDashboard() {
    const s = DB.getStats();
    updatePendingBadge(s.pending_orders);
    $('#main-content').html(`
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-icon si-orange">📦</div><div><div class="stat-val">${s.todays_orders}</div><div class="stat-lbl">Today's Orders</div></div></div>
        <div class="stat-card"><div class="stat-icon si-gold">⏳</div><div><div class="stat-val">${s.pending_orders}</div><div class="stat-lbl">Pending</div></div></div>
        <div class="stat-card"><div class="stat-icon si-green">💰</div><div><div class="stat-val">₱${parseFloat(s.todays_revenue).toLocaleString('en-PH',{minimumFractionDigits:2})}</div><div class="stat-lbl">Today's Revenue</div></div></div>
        <div class="stat-card"><div class="stat-icon si-smoke">👥</div><div><div class="stat-val">${s.total_customers}</div><div class="stat-lbl">Customers</div></div></div>
      </div>
      <div class="apanel">
        <div class="apanel-head"><h3>Recent Orders</h3><button class="bsm secondary" onclick="$('.anav-link[data-page=orders]').click()">View All</button></div>
        <div id="recent-table"></div>
      </div>`);

    const recent = DB.getOrders().slice(0, 8);
    if (!recent.length) { $('#recent-table').html('<p style="text-align:center;padding:28px;color:var(--muted)">No orders yet.</p>'); return; }
    const rows = recent.map(o => `<tr>
      <td><b style="color:var(--flame)">${esc(o.order_number)}</b></td>
      <td>${esc(o.customer_name)}</td>
      <td>${(o.items||[]).length} item(s)</td>
      <td><b>₱${parseFloat(o.total_amount).toFixed(2)}</b></td>
      <td><span class="badge badge-${o.status}">${o.status.replace('_',' ')}</span></td>
      <td>${fmtDate(o.created_at)}</td>
      <td><button class="bsm primary view-order-btn" data-id="${o.id}">View</button></td>
    </tr>`).join('');
    $('#recent-table').html(`<div class="tbl-wrap"><table class="dtable"><thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }

  function updatePendingBadge(n) {
    n > 0 ? $('.anav-badge').text(n).show() : $('.anav-badge').hide();
  }

  /* ── Orders ─────────────────────────────────────────────── */
  function renderOrders(filter = '') {
    $('#main-content').html(`
      <div class="apanel">
        <div class="apanel-head">
          <h3>All Orders</h3>
          <div class="panel-actions">
            <select id="status-filter" class="psearch" style="width:160px">
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button class="bsm secondary" id="refresh-orders">🔄 Refresh</button>
          </div>
        </div>
        <div id="orders-table"></div>
      </div>`);

    const drawOrders = (st) => {
      const orders = DB.getOrders(st || null);
      if (!orders.length) { $('#orders-table').html('<p style="text-align:center;padding:28px;color:var(--muted)">No orders found.</p>'); return; }
      const rows = orders.map(o => `<tr>
        <td><b style="color:var(--flame)">${esc(o.order_number)}</b></td>
        <td>${esc(o.customer_name)}<br><span style="font-size:.76rem;color:var(--muted)">${esc(o.customer_phone)}</span></td>
        <td>${(o.items||[]).length} item(s)</td>
        <td><b>₱${parseFloat(o.total_amount).toFixed(2)}</b></td>
        <td>
          <select class="status-sel order-status-sel" data-id="${o.id}">
            ${['pending','confirmed','preparing','out_for_delivery','delivered','cancelled'].map(s =>
              `<option value="${s}" ${o.status===s?'selected':''}>${s.replace('_',' ')}</option>`
            ).join('')}
          </select>
        </td>
        <td><span class="badge badge-${o.payment_status||'unpaid'}">${o.payment_status||'unpaid'}</span></td>
        <td>${fmtDate(o.created_at)}</td>
        <td><button class="bsm primary view-order-btn" data-id="${o.id}">Details</button></td>
      </tr>`).join('');
      $('#orders-table').html(`<div class="tbl-wrap"><table class="dtable"><thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Date</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`);
    };

    drawOrders(filter);
    $('#status-filter').val(filter).on('change', function () { drawOrders($(this).val()); });
    $('#refresh-orders').on('click', function () { drawOrders($('#status-filter').val()); updatePendingBadge(DB.getStats().pending_orders); });
  }

  $(document).on('change', '.order-status-sel', function () {
    const id = +$(this).data('id'), status = $(this).val();
    DB.updateOrderStatus(id, status);
    toast('Order status updated ✓');
    updatePendingBadge(DB.getStats().pending_orders);
  });

  /* ── View Order Detail ──────────────────────────────────── */
  $(document).on('click', '.view-order-btn', function () {
    const o = DB.getOrder(+$(this).data('id'));
    if (!o) return;
    const items = (o.items||[]).map(it =>
      `<div class="oi-row"><span class="oi-name">${it.qty}× ${esc(it.name)}</span><span class="oi-sub">₱${parseFloat(it.subtotal).toFixed(2)}</span></div>`
    ).join('');
    $('#order-detail-body').html(`
      <p><b>Order:</b> <span style="color:var(--flame)">${esc(o.order_number)}</span></p>
      <p style="margin:6px 0"><b>Customer:</b> ${esc(o.customer_name)}</p>
      <p style="margin-bottom:5px"><b>Phone:</b> ${esc(o.customer_phone)}</p>
      <p style="margin-bottom:5px"><b>Address:</b> ${esc(o.customer_address)}</p>
      ${o.delivery_notes ? `<p style="margin-bottom:5px"><b>Notes:</b> ${esc(o.delivery_notes)}</p>` : ''}
      <p style="margin-bottom:5px"><b>Payment:</b> ${esc(o.payment_method||'cash')}</p>
      <p style="margin-bottom:14px"><b>Status:</b> <span class="badge badge-${o.status}">${o.status.replace('_',' ')}</span></p>
      <div>${items}</div>
      <div class="order-tots">
        <div class="otr"><span>Subtotal</span><span>₱${parseFloat(o.subtotal).toFixed(2)}</span></div>
        <div class="otr"><span>Delivery Fee</span><span>₱${parseFloat(o.delivery_fee).toFixed(2)}</span></div>
        <div class="otr grand"><span>Total</span><span>₱${parseFloat(o.total_amount).toFixed(2)}</span></div>
      </div>`);
    openModal('#order-detail-modal');
  });

  /* ── Menu Items ─────────────────────────────────────────── */
  function renderMenu() {
    $('#main-content').html(`
      <div class="apanel">
        <div class="apanel-head">
          <h3>Menu Items</h3>
          <div class="panel-actions">
            <input type="text" class="psearch" id="item-search" placeholder="Search items…">
            <button class="bsm primary" id="add-item-btn">+ Add Item</button>
          </div>
        </div>
        <div id="items-table"></div>
      </div>`);
    drawItems();
    $(document).on('input', '#item-search', function () {
      const q = $(this).val().toLowerCase();
      $('.item-row').each(function () { $(this).toggle($(this).data('name').toLowerCase().includes(q)); });
    });
  }

  function drawItems() {
    const items = DB.getAllMenuItems();
    const cats  = DB.getCategories();
    const catMap = {}; cats.forEach(c => catMap[c.id] = c.name);
    if (!items.length) { $('#items-table').html('<p style="text-align:center;padding:28px;color:var(--muted)">No items yet. Click "+ Add Item".</p>'); return; }
    const rows = items.map(it => `<tr class="item-row" data-name="${esc(it.name)}">
      <td>
        <div class="ithumb">
          ${it.image ? `<img src="../images/food/${it.image}" alt="" onerror="this.parentElement.innerHTML='🍽️'">` : '🍽️'}
        </div>
      </td>
      <td><b>${esc(it.name)}</b></td>
      <td>${esc(catMap[it.category_id]||'—')}</td>
      <td>₱${parseFloat(it.price).toFixed(2)}</td>
      <td><span class="badge ${it.is_available!==false?'badge-delivered':'badge-cancelled'}">${it.is_available!==false?'Available':'Hidden'}</span></td>
      <td>${it.is_featured?'⭐':''}</td>
      <td>
        <button class="bsm secondary edit-item-btn" data-id="${it.id}">Edit</button>
        <button class="bsm danger delete-item-btn" data-id="${it.id}" style="margin-left:6px">Del</button>
      </td>
    </tr>`).join('');
    $('#items-table').html(`<div class="tbl-wrap"><table class="dtable"><thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Status</th><th>⭐</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }

  function catOptions(selId = '') {
    return DB.getCategories().map(c =>
      `<option value="${c.id}" ${c.id==selId?'selected':''}>${esc(c.name)}</option>`
    ).join('');
  }

  function openItemModal(item = null) {
    const isEdit = !!item;
    $('#imodal-title').text(isEdit ? 'Edit Item' : 'Add Menu Item');
    $('#i-id').val(isEdit ? item.id : '');
    $('#i-name').val(isEdit ? item.name : '');
    $('#i-cat').html(catOptions(isEdit ? item.category_id : ''));
    $('#i-desc').val(isEdit ? item.description : '');
    $('#i-price').val(isEdit ? item.price : '');
    $('#i-avail').prop('checked', isEdit ? item.is_available !== false : true);
    $('#i-featured').prop('checked', isEdit ? !!item.is_featured : false);
    // Show existing image preview
    $('#i-img-preview').html(isEdit && item.image
      ? `<img src="../images/food/${item.image}" alt="" onerror="this.remove()">`
      : '');
    openModal('#item-modal');
  }

  $(document).on('click', '#add-item-btn', () => openItemModal());
  $(document).on('click', '.edit-item-btn', function () { openItemModal(DB.getMenuItem(+$(this).data('id'))); });
  $(document).on('click', '.delete-item-btn', function () {
    if (!confirm('Delete this item?')) return;
    DB.deleteMenuItem(+$(this).data('id'));
    toast('Item deleted');
    drawItems();
  });

  /* ── Image to base64 ────────────────────────────────────── */
  $(document).on('change', '#i-image', function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      $('#i-img-preview').html(`<img src="${e.target.result}" alt="preview">`);
      $('#i-img-data').val(e.target.result); // store base64
    };
    reader.readAsDataURL(file);
  });

  $(document).on('click', '#save-item-btn', function () {
    const id    = +$('#i-id').val() || null;
    const name  = $('#i-name').val().trim();
    const catId = +$('#i-cat').val();
    const price = +$('#i-price').val();

    if (!name || !catId || !price) { toast('Name, Category & Price are required', false); return; }

    const existingItem = id ? DB.getMenuItem(id) : null;
    const imgData = $('#i-img-data').val(); // base64 or ''
    // Store base64 image directly in localStorage if provided
    let imageName = existingItem ? (existingItem.image || '') : '';
    if (imgData) {
      // Store base64 keyed by a unique name
      imageName = 'b64_' + (id || Date.now());
      localStorage.setItem('mi_img_' + imageName, imgData);
    }

    const data = {
      name, category_id: catId,
      description: $('#i-desc').val().trim(),
      price, image: imageName,
      is_available: $('#i-avail').is(':checked'),
      is_featured:  $('#i-featured').is(':checked')
    };

    if (id) { DB.updateMenuItem(id, data); toast('Item updated ✓'); }
    else     { DB.addMenuItem(data);       toast('Item added ✓');   }

    closeModal('#item-modal');
    drawItems();
    $('#i-img-data').val('');
  });

  /* ── Customers ──────────────────────────────────────────── */
  function renderCustomers() {
    const custs = DB.getCustomers();
    $('#main-content').html(`
      <div class="apanel">
        <div class="apanel-head">
          <h3>Customers <span style="font-size:.8rem;color:var(--muted);font-weight:400">(${custs.length} total)</span></h3>
          <input type="text" class="psearch" id="cust-search" placeholder="Search customers…">
        </div>
        <div id="custs-table"></div>
      </div>`);

    if (!custs.length) { $('#custs-table').html('<p style="text-align:center;padding:28px;color:var(--muted)">No customers yet.</p>'); return; }
    const rows = custs.map(c => `<tr class="cust-row" data-name="${esc(c.full_name)}">
      <td><b>${esc(c.full_name)}</b></td>
      <td>${esc(c.phone||'—')}</td>
      <td>${esc(c.email||'—')}</td>
      <td style="max-width:200px;font-size:.8rem">${esc(c.address||'—')}</td>
      <td>${c.total_orders||0}</td>
      <td><b>₱${parseFloat(c.total_spent||0).toFixed(2)}</b></td>
      <td>${fmtDate(c.created_at)}</td>
    </tr>`).join('');
    $('#custs-table').html(`<div class="tbl-wrap"><table class="dtable"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Orders</th><th>Spent</th><th>Since</th></tr></thead><tbody>${rows}</tbody></table></div>`);

    $(document).on('input', '#cust-search', function () {
      const q = $(this).val().toLowerCase();
      $('.cust-row').each(function () { $(this).toggle($(this).data('name').toLowerCase().includes(q)); });
    });
  }

  /* ── Modal helpers ──────────────────────────────────────── */
  const openModal  = sel => { $(sel).addClass('open'); $('body').css('overflow','hidden'); };
  const closeModal = sel => { $(sel).removeClass('open'); $('body').css('overflow',''); };

  $(document).on('click', '.amodal-overlay', function (e) { if ($(e.target).is('.amodal-overlay')) closeModal('.amodal-overlay'); });
  $(document).on('click', '.mx', function () { closeModal('.amodal-overlay'); });

  /* ── Helpers ────────────────────────────────────────────── */
  function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtDate(s) {
    const d = new Date(s);
    return d.toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'})+' '+
           d.toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'});
  }
});
