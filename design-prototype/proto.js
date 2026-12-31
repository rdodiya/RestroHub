/* Restroly admin prototypes: shared shell, theme, icons, sample data and small interactions.
   Static only: nothing here calls the backend. Sample data follows the backend DTO field names. */
(function () {
  'use strict';
  var THEME_KEY = 'restroly-theme';
  var root = document.documentElement;
  var page = document.body.dataset.page;

  /* ---------- Icons (Lucide paths, 24px grid, stroke) ---------- */
  var ICONS = {
    utensils: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/><path d="m19 5-7 7"/>',
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    chef: '<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    chevLeft: '<path d="m15 18-6-6 6-6"/>',
    chevRight: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c4.97 0 8.4 3.8 9.94 6.65a1 1 0 0 1 0 .7 13.2 13.2 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2.06 11.65a1 1 0 0 0 0 .7C3.6 15.2 7.03 19 12 19a9.74 9.74 0 0 0 5.39-1.61"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="m2 2 20 20"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.79a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
    send: '<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>',
    list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>'
  };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    Object.keys(ICONS).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>'; }).join('') +
    '</defs></svg>';
  document.body.insertAdjacentHTML('afterbegin', sprite);
  function icon(name, cls) { return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }

  /* ---------- Formatting ---------- */
  var inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  function inr(n) { return n == null ? '—' : '₹' + inrFmt.format(n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function timeLabel(iso) {
    return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- Sample data (shapes from the backend DTOs) ---------- */
  var BRANCHES = [
    { branchId: 11, name: 'Spice Route - Andheri', address: { city: 'Mumbai', state: 'Maharashtra' } },
    { branchId: 12, name: 'Spice Route - Bandra', address: { city: 'Mumbai', state: 'Maharashtra' } }
  ];
  var BRANCH_KEY = 'restroly-proto-branch';
  function selectedBranch() { try { return localStorage.getItem(BRANCH_KEY) || '11'; } catch (e) { return '11'; } }

  // OrderResponse + OrderItemResponse (order/dto). tableNumber 0 = counter.
  function item(id, foodName, isVeg, quantity, unitPrice, specialRequest) {
    return { id: id, foodName: foodName, isVeg: isVeg, quantity: quantity, unitPrice: unitPrice, subtotal: quantity * unitPrice, specialRequest: specialRequest || null };
  }
  function order(o) { o.totalAmount = o.items.reduce(function (s, i) { return s + i.subtotal; }, 0); return o; }
  var today = new Date(); today.setSeconds(0, 0);
  function at(h, m) { var d = new Date(today); d.setHours(h, m); return d.toISOString(); }
  var ORDERS = [
    order({ orderId: 1052, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 4, customerName: 'Rohan Mehta', customerPhone: '98201 44718', specialInstructions: 'Less spicy please', status: 'PENDING', paymentStatus: 'UNPAID', orderSource: 'TABLE_QR', createdAt: at(13, 42),
      items: [item(1, 'Paneer Tikka', true, 1, 280), item(2, 'Butter Naan', true, 3, 60), item(3, 'Dal Makhani', true, 1, 260)] }),
    order({ orderId: 1051, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 0, customerName: 'Sneha Kulkarni', customerPhone: '99675 20031', status: 'PENDING', paymentStatus: 'UNPAID', orderSource: 'COUNTER_QR', createdAt: at(13, 39),
      items: [item(4, 'Veg Biryani', true, 1, 300), item(5, 'Sweet Lassi', true, 2, 110)] }),
    order({ orderId: 1050, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 7, customerName: 'Arjun Nair', customerPhone: '98330 61295', status: 'CONFIRMED', paymentStatus: 'UNPAID', orderSource: 'STAFF', createdAt: at(13, 35),
      items: [item(6, 'Chicken 65', false, 1, 320), item(7, 'Jeera Rice', true, 1, 180)] }),
    order({ orderId: 1049, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 2, customerName: 'Fatima Shaikh', customerPhone: '90040 87712', status: 'PREPARING', paymentStatus: 'LINK_SENT', orderSource: 'TABLE_QR', createdAt: at(13, 28),
      items: [item(8, 'Butter Chicken', false, 1, 380), item(9, 'Garlic Naan', true, 2, 70, 'Extra butter'), item(10, 'Masala Chaas', true, 2, 70)] }),
    order({ orderId: 1048, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 9, customerName: 'Vikram Desai', customerPhone: '98190 33456', status: 'PREPARING', paymentStatus: 'UNPAID', orderSource: 'TABLE_QR', createdAt: at(13, 21),
      items: [item(11, 'Hara Bhara Kebab', true, 2, 240), item(12, 'Masala Chai', true, 2, 50)] }),
    order({ orderId: 1047, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 5, customerName: 'Ananya Iyer', customerPhone: '97692 10884', status: 'READY', paymentStatus: 'LINK_SENT', orderSource: 'TABLE_QR', createdAt: at(13, 10),
      items: [item(13, 'Mutton Rogan Josh', false, 1, 460), item(14, 'Tandoori Roti', true, 4, 40)] }),
    order({ orderId: 1046, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 1, customerName: 'Karan Malhotra', customerPhone: '98925 70312', status: 'SERVED', paymentStatus: 'LINK_SENT', orderSource: 'TABLE_QR', createdAt: at(12, 58),
      items: [item(15, 'Chole Bhature', true, 2, 220), item(16, 'Sweet Lassi', true, 2, 110)] }),
    order({ orderId: 1045, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 6, customerName: 'Meera Joshi', customerPhone: '99300 45127', status: 'BILLED', paymentStatus: 'VERIFIED_BY_STAFF', orderSource: 'TABLE_QR', createdAt: at(12, 44),
      items: [item(17, 'Paneer Butter Masala', true, 1, 320), item(18, 'Butter Naan', true, 2, 60), item(19, 'Gulab Jamun', true, 2, 120)] }),
    order({ orderId: 1044, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 3, customerName: 'Walk-in', customerPhone: null, status: 'COMPLETED', paymentStatus: 'VERIFIED_BY_STAFF', orderSource: 'STAFF', createdAt: at(12, 30),
      items: [item(20, 'Veg Thali', true, 2, 280)] }),
    order({ orderId: 1043, branchId: 11, branchName: 'Spice Route - Andheri', tableNumber: 8, customerName: 'Imran Qureshi', customerPhone: '98674 22091', status: 'CANCELLED', paymentStatus: 'UNPAID', orderSource: 'TABLE_QR', createdAt: at(12, 18),
      items: [item(21, 'Chicken Biryani', false, 1, 360)] })
  ];

  // OrderStatus labels (common/enums/OrderStatus) and the card's next action (OrderCard.jsx)
  var STATUS = {
    PENDING: 'Pending', CONFIRMED: 'Confirmed', PREPARING: 'Preparing', READY: 'Ready',
    SERVED: 'Served', BILLED: 'Billed', COMPLETED: 'Completed', CANCELLED: 'Cancelled'
  };
  var NEXT = {
    PENDING: ['PREPARING', 'Start Preparing'], CONFIRMED: ['PREPARING', 'Start Preparing'],
    PREPARING: ['READY', 'Mark Ready'], READY: ['BILLED', 'Generate Bill'], BILLED: ['COMPLETED', 'Complete Order']
  };
  function statusChip(s) { return '<span class="chip st-' + s + '">' + STATUS[s] + '</span>'; }
  function tableLabel(n) { return n === 0 ? 'Counter' : 'Table ' + n; }

  function orderCard(o) {
    var next = NEXT[o.status];
    var initial = (o.customerName || 'W').trim().charAt(0).toUpperCase();
    return '<article class="ocard slip" data-order="' + o.orderId + '" aria-labelledby="o' + o.orderId + '-h">' +
      '<header class="ocard-top">' +
        '<h3 id="o' + o.orderId + '-h"><span class="num">#' + o.orderId + '</span><span class="where">' + tableLabel(o.tableNumber) + '</span></h3>' +
        statusChip(o.status) +
      '</header>' +
      '<p class="ocard-time meta num">' + icon('clock', 'icon-sm') + timeLabel(o.createdAt) + '</p>' +
      '<div class="ocard-cust"><span class="avatar soft sm" aria-hidden="true">' + esc(initial) + '</span><div><b>' + esc(o.customerName || 'Walk-in') + '</b><span class="num">' + esc(o.customerPhone || '—') + '</span></div></div>' +
      '<ul class="ocard-items">' + o.items.map(function (i) {
        return '<li><span><span class="num">' + i.quantity + 'x</span> ' + esc(i.foodName) + (i.specialRequest ? '<small>' + esc(i.specialRequest) + '</small>' : '') + '</span><span class="num">' + inr(i.subtotal) + '</span></li>';
      }).join('') + '</ul>' +
      '<footer class="ocard-foot">' +
        '<div class="ocard-total"><span>Total</span><b class="num">' + inr(o.totalAmount) + '</b></div>' +
        (next || o.status === 'PENDING' ? '<div class="ocard-actions">' +
          (o.status === 'PENDING' ? '<button class="btn btn-ghost" type="button" data-cancel="' + o.orderId + '">Cancel</button>' : '') +
          (next ? '<button class="btn btn-primary" type="button" data-advance="' + o.orderId + '">' + next[1] + '</button>' : '') +
        '</div>' : '') +
      '</footer>' +
    '</article>';
  }

  /* ---------- Toast ---------- */
  var toasts = document.createElement('div');
  toasts.className = 'toasts'; toasts.setAttribute('role', 'status'); toasts.setAttribute('aria-live', 'polite');
  document.body.appendChild(toasts);
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast'; t.innerHTML = icon('check', 'icon-sm') + '<span>' + esc(msg) + '</span>';
    toasts.appendChild(t);
    setTimeout(function () { t.remove(); }, 3600);
  }

  /* ---------- Shell ---------- */
  // Nav as the restaurant owner (ADMIN) sees it: Sidebar.jsx navSections filtered by utils/auth canAccessPath.
  var NAV = [
    { label: 'Menu', items: [
      { name: 'Dashboard', href: 'dashboard.html', icon: 'dashboard', id: 'dashboard' },
      { name: 'Kitchen Display', icon: 'chef' },
      { name: 'Menus', href: 'menu.html', icon: 'utensils', id: 'menu' },
      { name: 'Orders', href: 'orders.html', icon: 'cart', id: 'orders' }
    ] },
    { label: 'Management', items: [
      { name: 'Store', icon: 'store', children: [{ name: 'Branches', icon: 'building' }] },
      { name: 'Marketing', icon: 'megaphone', children: [{ name: 'Website', icon: 'globe' }] }
    ] },
    { label: 'Payments', items: [{ name: 'UPI Links', icon: 'card' }] }
  ];
  function navLink(it, sub) {
    if (it.children) {
      var sid = 'sb-' + it.name.toLowerCase();
      return '<li><button class="sb-link" type="button" aria-expanded="false" aria-controls="' + sid + '">' + icon(it.icon) + '<span>' + it.name + '</span>' + icon('chevDown', 'chev') + '</button>' +
        '<ul class="sb-sub" id="' + sid + '" hidden>' + it.children.map(function (c) { return navLink(c, true); }).join('') + '</ul></li>';
    }
    var href = it.href || '#';
    var cur = it.id === page ? ' aria-current="page"' : '';
    var na = it.href ? '' : ' data-na="' + it.name + '"';
    return '<li><a class="sb-link" href="' + href + '"' + cur + na + '>' + icon(it.icon, sub ? 'icon-sm' : '') + '<span>' + it.name + '</span></a></li>';
  }
  var branchId = selectedBranch();
  var branchName = branchId === 'all' ? 'All branches' : (BRANCHES.filter(function (b) { return String(b.branchId) === branchId; })[0] || BRANCHES[0]).name;

  var sidebar =
    '<aside class="sidebar" id="sidebar" aria-label="Admin navigation">' +
      '<div class="sb-brand">' +
        '<a class="brand" href="landing-brand.html"><span class="brand-mark">' + icon('utensils') + '</span><span class="brand-name">Restro<em>ly</em><span class="brand-sub">Admin Panel</span></span></a>' +
        '<button class="icon-btn drawer-close" type="button" aria-label="Close menu">' + icon('x') + '</button>' +
      '</div>' +
      '<nav class="sb-nav">' + NAV.map(function (g) {
        return '<div class="sb-group"><p class="sb-label">' + g.label + '</p><ul class="sb-list">' + g.items.map(function (i) { return navLink(i); }).join('') + '</ul></div>';
      }).join('') + '</nav>' +
      '<div class="sb-foot"><div class="sb-rest"><span class="ic">' + icon('store', 'icon-sm') + '</span><div><b>Spice Route</b><span class="sb-branch">' + esc(branchName) + '</span></div></div></div>' +
    '</aside><div class="scrim" aria-hidden="true"></div>';

  var NOTIFS = [
    { id: 1, title: 'Table 5 called a waiter', desc: 'Spice Route - Andheri', time: '1 min ago' },
    { id: 2, title: 'Table 2 requested the bill', desc: 'Spice Route - Andheri', time: '4 min ago' }
  ];
  var topbar =
    '<header class="topbar">' +
      '<button class="icon-btn open-drawer" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">' + icon('menu') + '</button>' +
      '<label class="search"><span class="sr-only">Search</span>' + icon('search', 'icon-sm') + '<input type="search" placeholder="Search"></label>' +
      '<label class="branch-pick"><span class="sr-only">Branch</span><select class="input" id="branch-select">' +
        '<option value="all">All Branches</option>' +
        BRANCHES.map(function (b) { return '<option value="' + b.branchId + '"' + (String(b.branchId) === branchId ? ' selected' : '') + '>' + b.name + '</option>'; }).join('') +
      '</select></label>' +
      '<div class="tb-end">' +
        '<button class="icon-btn theme-btn" type="button" aria-pressed="false" aria-label="Dark mode">' + icon('moon', 'i-moon') + icon('sun', 'i-sun') + '</button>' +
        '<div class="bell-wrap"><button class="icon-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="dd-notif" aria-label="Notifications, 2 new">' + icon('bell') + '<span class="badge-dot num" aria-hidden="true">2</span></button>' +
          '<div class="dropdown" id="dd-notif" hidden><div class="dd-head"><h2>Notifications</h2><span class="chip chip-accent plain notif-count">2 new</span></div>' +
          '<ul class="notif-list">' + NOTIFS.map(function (n) {
            return '<li class="notif"><div class="txt"><b>' + n.title + '</b><span>' + n.desc + '</span><span class="num">' + n.time + '</span></div><button class="btn btn-secondary" type="button" data-done>' + icon('check', 'icon-sm') + 'Done</button></li>';
          }).join('') + '</ul><p class="notif-empty" hidden>No active service requests</p><p class="dd-foot">Live service requests</p></div></div>' +
        '<div class="prof-wrap"><button class="prof-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="dd-prof" aria-label="Account menu"><span class="avatar" aria-hidden="true">PS</span><span class="who"><b>Priya Sharma</b><span>owner.a@restroly.test</span></span>' + icon('chevDown', 'icon-sm chev') + '</button>' +
          '<div class="dropdown narrow" id="dd-prof" hidden><div class="dd-who"><b>Priya Sharma</b><span>owner.a@restroly.test</span></div>' +
          '<a class="dd-item" href="profile.html">' + icon('user', 'icon-sm') + 'My Profile</a>' +
          '<a class="dd-item" href="#" data-na="Help &amp; Support">' + icon('help', 'icon-sm') + 'Help &amp; Support</a>' +
          '<div class="dd-sep"></div><a class="dd-item danger" href="landing-brand.html">' + icon('logout', 'icon-sm') + 'Sign Out</a></div></div>' +
      '</div>' +
    '</header>';

  var app = document.querySelector('.app');
  var mainEl = document.getElementById('main');
  app.insertAdjacentHTML('afterbegin', sidebar);
  var col = document.createElement('div');
  col.className = 'main-col';
  mainEl.parentNode.insertBefore(col, mainEl);
  col.insertAdjacentHTML('afterbegin', topbar);
  col.appendChild(mainEl);
  document.body.insertAdjacentHTML('afterbegin', '<a class="skip" href="#main">Skip to content</a>');

  /* Theme toggle */
  var themeBtn = document.querySelector('.theme-btn');
  function syncTheme() {
    var dark = root.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
  }
  themeBtn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* Drawer */
  var sb = document.getElementById('sidebar'), scrim = document.querySelector('.scrim'), opener = document.querySelector('.open-drawer');
  function drawer(open) {
    sb.classList.toggle('open', open); scrim.classList.toggle('on', open);
    opener.setAttribute('aria-expanded', String(open));
    if (open) sb.querySelector('.drawer-close').focus(); else opener.focus();
  }
  opener.addEventListener('click', function () { drawer(true); });
  sb.querySelector('.drawer-close').addEventListener('click', function () { drawer(false); });
  scrim.addEventListener('click', function () { drawer(false); });

  /* Expandable nav groups */
  sb.querySelectorAll('button[aria-controls^="sb-"]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
    });
  });

  /* Branch select: stored for all pages */
  document.getElementById('branch-select').addEventListener('change', function (e) {
    try { localStorage.setItem(BRANCH_KEY, e.target.value); } catch (err) {}
    var label = e.target.value === 'all' ? 'All branches' : e.target.options[e.target.selectedIndex].text;
    sb.querySelector('.sb-branch').textContent = label;
    toast('Showing ' + label);
    document.dispatchEvent(new CustomEvent('branchchange', { detail: e.target.value }));
  });

  /* Dropdowns */
  var openDd = null;
  function closeDd(focusBack) {
    if (!openDd) return;
    openDd.panel.hidden = true; openDd.btn.setAttribute('aria-expanded', 'false');
    if (focusBack) openDd.btn.focus();
    openDd = null;
  }
  document.querySelectorAll('[aria-haspopup][aria-controls]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = openDd && openDd.panel === panel;
      closeDd(false);
      if (!wasOpen) { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); openDd = { btn: btn, panel: panel }; }
    });
  });
  document.addEventListener('click', function (e) { if (openDd && !openDd.panel.contains(e.target)) closeDd(false); });

  /* Notifications: Done */
  var bellBtn = document.querySelector('.bell-wrap > .icon-btn');
  document.getElementById('dd-notif').addEventListener('click', function (e) {
    var done = e.target.closest('[data-done]');
    if (!done) return;
    done.closest('.notif').remove();
    var left = this.querySelectorAll('.notif').length;
    var badge = bellBtn.querySelector('.badge-dot');
    this.querySelector('.notif-count').textContent = left + ' new';
    if (left) { badge.textContent = left; } else { badge.remove(); this.querySelector('.notif-count').remove(); this.querySelector('.notif-empty').hidden = false; }
    bellBtn.setAttribute('aria-label', 'Notifications' + (left ? ', ' + left + ' new' : ''));
    toast('Request marked as done');
    bellBtn.focus();
    closeDd(false);
  });

  /* Links to screens outside this prototype */
  document.addEventListener('click', function (e) {
    var na = e.target.closest('[data-na]');
    if (na) { e.preventDefault(); toast(na.dataset.na + ' is not part of this prototype'); }
  });

  /* Dialogs: [data-open="id"] opens, [data-close] closes, clicking the backdrop closes */
  document.addEventListener('click', function (e) {
    var op = e.target.closest('[data-open]');
    if (op) { var d = document.getElementById(op.dataset.open); if (d) { d.showModal(); d.dispatchEvent(new CustomEvent('opened', { detail: op })); } return; }
    var cl = e.target.closest('[data-close]');
    if (cl) { cl.closest('dialog').close(); return; }
    if (e.target.matches('dialog.modal')) {
      var r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
    }
  });

  /* Tabs: role=tablist > role=tab[aria-controls] */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
      });
      if (focus) t.focus();
      list.dispatchEvent(new CustomEvent('tabchange', { detail: t }));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (j === null) return;
        e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
  });

  /* Escape closes drawer and dropdowns (dialogs close natively) */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (openDd) closeDd(true);
    else if (sb.classList.contains('open')) drawer(false);
  });

  window.PROTO = {
    icon: icon, inr: inr, esc: esc, toast: toast, timeLabel: timeLabel,
    BRANCHES: BRANCHES, ORDERS: ORDERS, STATUS: STATUS, NEXT: NEXT,
    statusChip: statusChip, orderCard: orderCard, tableLabel: tableLabel, branchId: function () { return document.getElementById('branch-select').value; }
  };
})();
