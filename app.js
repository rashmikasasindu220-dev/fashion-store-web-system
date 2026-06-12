seedVeloraData();

const state = {
  products: getProducts(),
  cart: getCart(),
  category: 'All',
  search: '',
  sort: 'featured'
};

const grid = document.getElementById('productGrid');
const emptyState = document.getElementById('emptyState');
const categoryFilter = document.getElementById('categoryFilter');
const sortFilter = document.getElementById('sortFilter');
const searchInput = document.getElementById('searchInput');
const cartDrawer = document.getElementById('cartDrawer');
const overlay = document.getElementById('overlay');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const subtotalText = document.getElementById('subtotalText');
const shippingText = document.getElementById('shippingText');
const totalText = document.getElementById('totalText');
const checkoutModal = document.getElementById('checkoutModal');

function initStorefront() {
  document.getElementById('year').textContent = new Date().getFullYear();
  const settings = getSettings();
  document.getElementById('footerPhone').textContent = `+${settings.whatsapp}`;
  document.getElementById('footerEmail').textContent = settings.email;
  document.getElementById('metricProducts').textContent = state.products.length;
  setupNavigation();
  setupFilters();
  renderProducts();
  renderCart();
  setupCartEvents();
  setupReveal();
}

function setupNavigation() {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.getElementById('navLinks');
  menuToggle?.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  navLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
}
function setupFilters() {
  const categories = ['All', ...new Set(state.products.map(p => p.category).filter(Boolean))];
  categoryFilter.innerHTML = categories.map(cat => `<option value="${safeText(cat)}">${safeText(cat)}</option>`).join('');
  categoryFilter.addEventListener('change', e => { state.category = e.target.value; renderProducts(); });
  sortFilter.addEventListener('change', e => { state.sort = e.target.value; renderProducts(); });
  searchInput.addEventListener('input', e => { state.search = e.target.value.trim().toLowerCase(); renderProducts(); });
}
function getFilteredProducts() {
  let products = [...state.products];
  if (state.category !== 'All') products = products.filter(p => p.category === state.category);
  if (state.search) {
    products = products.filter(p => `${p.name} ${p.category} ${p.description} ${p.badge}`.toLowerCase().includes(state.search));
  }
  if (state.sort === 'priceLow') products.sort((a,b) => Number(a.price) - Number(b.price));
  if (state.sort === 'priceHigh') products.sort((a,b) => Number(b.price) - Number(a.price));
  if (state.sort === 'stock') products.sort((a,b) => Number(b.stock) - Number(a.stock));
  return products;
}
function renderProducts() {
  state.products = getProducts();
  const products = getFilteredProducts();
  emptyState.classList.toggle('hidden', products.length > 0);
  grid.innerHTML = products.map(product => {
    const stockClass = product.stock <= 0 ? 'out' : product.stock <= 6 ? 'low' : '';
    const stockText = product.stock <= 0 ? 'Out of stock' : product.stock <= 6 ? `${product.stock} left` : `${product.stock} in stock`;
    return `<article class="product-card reveal visible">
      <div class="product-badge">${safeText(product.badge || 'New')}</div>
      <div class="stock-pill ${stockClass}">${stockText}</div>
      <div class="product-image"><img src="${safeText(product.image)}" alt="${safeText(product.name)}" onerror="this.src='assets/satin-shirt.svg'"></div>
      <div class="product-info">
        <div class="product-meta">${safeText(product.category)}</div>
        <h3>${safeText(product.name)}</h3>
        <p>${safeText(product.description || '')}</p>
        <div class="product-row"><strong class="price">${money(product.price)}</strong><button class="add-cart" data-id="${safeText(product.id)}" ${product.stock <= 0 ? 'disabled' : ''}>${product.stock <= 0 ? 'Sold Out' : 'Add to Bag'}</button></div>
      </div>
    </article>`;
  }).join('');
  grid.querySelectorAll('.add-cart').forEach(btn => btn.addEventListener('click', () => addToCart(btn.dataset.id)));
}
function addToCart(productId) {
  const product = getProducts().find(p => p.id === productId);
  if (!product || product.stock <= 0) return;
  const current = state.cart.find(item => item.productId === productId);
  if (current) {
    if (current.qty >= product.stock) return alert('No more stock available for this product.');
    current.qty += 1;
  } else {
    state.cart.push({ productId, qty: 1 });
  }
  saveCart(state.cart);
  renderCart();
  openCart();
}
function updateQty(productId, delta) {
  const product = getProducts().find(p => p.id === productId);
  const item = state.cart.find(i => i.productId === productId);
  if (!item || !product) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter(i => i.productId !== productId);
  if (item.qty > product.stock) item.qty = product.stock;
  saveCart(state.cart);
  renderCart();
}
function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.productId !== productId);
  saveCart(state.cart);
  renderCart();
}
function renderCart() {
  const products = getProducts();
  const items = state.cart.map(item => ({ ...item, product: products.find(p => p.id === item.productId) })).filter(item => item.product);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  cartCount.textContent = count;
  if (!items.length) {
    cartItems.innerHTML = `<div class="empty-state"><h3>Your bag is empty</h3><p>Add products to create a WhatsApp order.</p></div>`;
  } else {
    cartItems.innerHTML = items.map(item => `<div class="cart-item">
      <img src="${safeText(item.product.image)}" alt="${safeText(item.product.name)}">
      <div><h3>${safeText(item.product.name)}</h3><small>${money(item.product.price)} × ${item.qty}</small><div class="quantity-controls"><button data-minus="${item.productId}">−</button><span>${item.qty}</span><button data-plus="${item.productId}">+</button></div></div>
      <button class="remove-item" data-remove="${item.productId}">Remove</button>
    </div>`).join('');
  }
  const totals = calcOrderTotals(state.cart);
  subtotalText.textContent = money(totals.subtotal);
  shippingText.textContent = money(totals.shipping);
  totalText.textContent = money(totals.total);
  cartItems.querySelectorAll('[data-plus]').forEach(b => b.addEventListener('click', () => updateQty(b.dataset.plus, 1)));
  cartItems.querySelectorAll('[data-minus]').forEach(b => b.addEventListener('click', () => updateQty(b.dataset.minus, -1)));
  cartItems.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => removeFromCart(b.dataset.remove)));
}
function openCart() { cartDrawer.classList.add('open'); overlay.classList.add('open'); cartDrawer.setAttribute('aria-hidden', 'false'); }
function closeCart() { cartDrawer.classList.remove('open'); overlay.classList.remove('open'); cartDrawer.setAttribute('aria-hidden', 'true'); }
function setupCartEvents() {
  document.querySelectorAll('.cart-open').forEach(btn => btn.addEventListener('click', openCart));
  document.getElementById('closeCart').addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);
  document.getElementById('clearCartBtn').addEventListener('click', () => { state.cart = []; saveCart([]); renderCart(); });
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!state.cart.length) return alert('Please add at least one product.');
    checkoutModal.showModal();
  });
  document.getElementById('closeCheckout').addEventListener('click', () => checkoutModal.close());
  document.getElementById('checkoutForm').addEventListener('submit', submitOrder);
}
function submitOrder(event) {
  event.preventDefault();
  const products = getProducts();
  const items = state.cart.map(item => ({
    productId: item.productId,
    name: products.find(p => p.id === item.productId)?.name || 'Product',
    price: products.find(p => p.id === item.productId)?.price || 0,
    qty: item.qty
  }));
  if (!items.length) return;
  for (const item of items) {
    const product = products.find(p => p.id === item.productId);
    if (product && item.qty > product.stock) return alert(`${product.name} has only ${product.stock} items left.`);
  }
  const totals = calcOrderTotals(state.cart);
  const order = {
    id: uid('ORD'),
    createdAt: new Date().toISOString(),
    status: 'New',
    customer: {
      name: document.getElementById('customerName').value.trim(),
      phone: document.getElementById('customerPhone').value.trim(),
      address: document.getElementById('customerAddress').value.trim(),
      notes: document.getElementById('customerNotes').value.trim()
    },
    items,
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    total: totals.total
  };
  items.forEach(item => {
    const product = products.find(p => p.id === item.productId);
    if (product) product.stock = Math.max(0, Number(product.stock) - Number(item.qty));
  });
  saveProducts(products);
  const orders = getOrders();
  orders.unshift(order);
  saveOrders(orders);
  state.cart = [];
  saveCart([]);
  renderCart();
  renderProducts();
  checkoutModal.close();
  closeCart();
  const settings = getSettings();
  const message = buildWhatsappMessage(order, settings);
  window.open(`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`, '_blank');
  alert('Order saved successfully. WhatsApp order message opened.');
}
function buildWhatsappMessage(order, settings) {
  const lines = [];
  lines.push(`Hello ${settings.storeName}, I want to place an order.`);
  lines.push(`Order ID: ${order.id}`);
  lines.push('');
  order.items.forEach((item, index) => lines.push(`${index + 1}. ${item.name} x ${item.qty} - ${money(item.price * item.qty)}`));
  lines.push('');
  lines.push(`Subtotal: ${money(order.subtotal)}`);
  lines.push(`Shipping: ${money(order.shipping)}`);
  lines.push(`Total: ${money(order.total)}`);
  lines.push('');
  lines.push(`Name: ${order.customer.name}`);
  lines.push(`Phone: ${order.customer.phone}`);
  lines.push(`Address: ${order.customer.address || '-'}`);
  lines.push(`Notes: ${order.customer.notes || '-'}`);
  return lines.join('\n');
}
function setupReveal() {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

initStorefront();
