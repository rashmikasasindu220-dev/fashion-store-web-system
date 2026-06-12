seedVeloraData();

let products = getProducts();
let orders = getOrders();
let settings = getSettings();

const loginScreen = document.getElementById('loginScreen');
const adminApp = document.getElementById('adminApp');
const adminTitle = document.getElementById('adminTitle');
const panels = {
  dashboard: document.getElementById('dashboardPanel'),
  products: document.getElementById('productsPanel'),
  orders: document.getElementById('ordersPanel'),
  settings: document.getElementById('settingsPanel')
};

function initAdmin() {
  setupLogin();
  setupTabs();
  setupProductForm();
  setupOrders();
  setupSettings();
  setupDataTools();
  if (readJSON(VF_KEYS.session, false)) showAdmin();
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
}
function setupLogin() {
  document.getElementById('loginForm').addEventListener('submit', event => {
    event.preventDefault();
    settings = getSettings();
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;
    if (user === settings.adminUser && pass === settings.adminPass) {
      writeJSON(VF_KEYS.session, true);
      showAdmin();
    } else {
      document.getElementById('loginError').textContent = 'Wrong username or password.';
    }
  });
  document.getElementById('logoutBtn').addEventListener('click', () => {
    writeJSON(VF_KEYS.session, false);
    adminApp.classList.add('hidden');
    loginScreen.classList.remove('hidden');
  });
}
function showAdmin() {
  loginScreen.classList.add('hidden');
  adminApp.classList.remove('hidden');
  refreshAll();
}
function setupTabs() {
  document.querySelectorAll('.admin-tab[data-tab]').forEach(button => button.addEventListener('click', () => activateTab(button.dataset.tab)));
}
function activateTab(tab) {
  document.querySelectorAll('.admin-tab[data-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
  Object.entries(panels).forEach(([name, panel]) => panel.classList.toggle('active', name === tab));
  adminTitle.textContent = tab.charAt(0).toUpperCase() + tab.slice(1);
  refreshAll();
}
function refreshAll() {
  products = getProducts();
  orders = getOrders();
  settings = getSettings();
  renderDashboard();
  renderProductsTable();
  renderOrdersTable();
  fillSettings();
  fillCategoryList();
}
function renderDashboard() {
  const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const lowStock = products.filter(p => Number(p.stock) <= 6).length;
  document.getElementById('statProducts').textContent = products.length;
  document.getElementById('statOrders').textContent = orders.length;
  document.getElementById('statRevenue').textContent = money(revenue);
  document.getElementById('statLowStock').textContent = lowStock;
  document.getElementById('recentOrders').innerHTML = orders.slice(0, 6).map(order => `<div class="mini-row"><span>${safeText(order.id)}<br><small>${safeText(order.customer?.name || 'Customer')}</small></span><strong>${money(order.total)}</strong></div>`).join('') || '<p class="muted">No orders yet.</p>';
  document.getElementById('lowStockList').innerHTML = products.filter(p => Number(p.stock) <= 6).slice(0, 8).map(product => `<div class="mini-row"><span>${safeText(product.name)}<br><small>${safeText(product.category)}</small></span><strong>${product.stock}</strong></div>`).join('') || '<p class="muted">No low stock products.</p>';
}
function setupProductForm() {
  document.getElementById('productForm').addEventListener('submit', event => {
    event.preventDefault();
    const id = document.getElementById('productId').value || uid('P');
    const product = {
      id,
      name: document.getElementById('productName').value.trim(),
      category: document.getElementById('productCategory').value.trim(),
      price: Number(document.getElementById('productPrice').value || 0),
      stock: Number(document.getElementById('productStock').value || 0),
      image: document.getElementById('productImage').value.trim() || 'assets/satin-shirt.svg',
      badge: document.getElementById('productBadge').value.trim() || 'New',
      description: document.getElementById('productDescription').value.trim()
    };
    const existingIndex = products.findIndex(p => p.id === id);
    if (existingIndex >= 0) products[existingIndex] = product; else products.unshift(product);
    saveProducts(products);
    resetProductForm();
    refreshAll();
    alert('Product saved successfully.');
  });
  document.getElementById('resetProductForm').addEventListener('click', resetProductForm);
  document.getElementById('adminProductSearch').addEventListener('input', renderProductsTable);
}
function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.getElementById('productFormTitle').textContent = 'Add Product';
}
function fillCategoryList() {
  const cats = [...new Set(products.map(p => p.category).filter(Boolean))];
  document.getElementById('categoryList').innerHTML = cats.map(cat => `<option value="${safeText(cat)}"></option>`).join('');
}
function renderProductsTable() {
  const query = (document.getElementById('adminProductSearch')?.value || '').toLowerCase();
  const filtered = products.filter(p => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query));
  document.getElementById('productTable').innerHTML = filtered.map(product => `<tr>
    <td><strong>${safeText(product.name)}</strong><br><small>${safeText(product.id)}</small></td>
    <td>${safeText(product.category)}</td>
    <td>${money(product.price)}</td>
    <td>${Number(product.stock) <= 6 ? '<strong style="color:#facc15">' + product.stock + '</strong>' : product.stock}</td>
    <td><div class="table-actions"><button data-edit="${safeText(product.id)}">Edit</button><button class="danger" data-delete="${safeText(product.id)}">Delete</button></div></td>
  </tr>`).join('') || '<tr><td colspan="5">No products found.</td></tr>';
  document.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => editProduct(btn.dataset.edit)));
  document.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => deleteProduct(btn.dataset.delete)));
}
function editProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  document.getElementById('productFormTitle').textContent = 'Edit Product';
  document.getElementById('productId').value = product.id;
  document.getElementById('productName').value = product.name;
  document.getElementById('productCategory').value = product.category;
  document.getElementById('productPrice').value = product.price;
  document.getElementById('productStock').value = product.stock;
  document.getElementById('productImage').value = product.image;
  document.getElementById('productBadge').value = product.badge || '';
  document.getElementById('productDescription').value = product.description || '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  products = products.filter(p => p.id !== id);
  saveProducts(products);
  refreshAll();
}
function setupOrders() {
  document.getElementById('orderSearch').addEventListener('input', renderOrdersTable);
  document.getElementById('closeOrderModal').addEventListener('click', () => document.getElementById('orderModal').close());
}
function renderOrdersTable() {
  const query = (document.getElementById('orderSearch')?.value || '').toLowerCase();
  const filtered = orders.filter(order => `${order.id} ${order.customer?.name} ${order.customer?.phone}`.toLowerCase().includes(query));
  document.getElementById('orderTable').innerHTML = filtered.map(order => `<tr>
    <td><strong>${safeText(order.id)}</strong><br><small>${new Date(order.createdAt).toLocaleString()}</small></td>
    <td>${safeText(order.customer?.name || '-')}<br><small>${safeText(order.customer?.phone || '-')}</small></td>
    <td>${order.items?.length || 0} items</td>
    <td><strong>${money(order.total)}</strong></td>
    <td><select class="status-select" data-status="${safeText(order.id)}"><option ${order.status==='New'?'selected':''}>New</option><option ${order.status==='Processing'?'selected':''}>Processing</option><option ${order.status==='Completed'?'selected':''}>Completed</option><option ${order.status==='Cancelled'?'selected':''}>Cancelled</option></select></td>
    <td><div class="table-actions"><button data-view-order="${safeText(order.id)}">View</button><button class="danger" data-delete-order="${safeText(order.id)}">Delete</button></div></td>
  </tr>`).join('') || '<tr><td colspan="6">No orders yet.</td></tr>';
  document.querySelectorAll('[data-status]').forEach(select => select.addEventListener('change', () => updateOrderStatus(select.dataset.status, select.value)));
  document.querySelectorAll('[data-view-order]').forEach(btn => btn.addEventListener('click', () => viewOrder(btn.dataset.viewOrder)));
  document.querySelectorAll('[data-delete-order]').forEach(btn => btn.addEventListener('click', () => deleteOrder(btn.dataset.deleteOrder)));
}
function updateOrderStatus(id, status) {
  const order = orders.find(o => o.id === id);
  if (order) order.status = status;
  saveOrders(orders);
  refreshAll();
}
function viewOrder(id) {
  const order = orders.find(o => o.id === id);
  if (!order) return;
  document.getElementById('orderModalBody').innerHTML = `<h2>${safeText(order.id)}</h2>
    <p class="muted">${new Date(order.createdAt).toLocaleString()} • Status: <strong>${safeText(order.status)}</strong></p>
    <p><strong>Customer:</strong> ${safeText(order.customer?.name)}<br><strong>Phone:</strong> ${safeText(order.customer?.phone)}<br><strong>Address:</strong> ${safeText(order.customer?.address || '-')}<br><strong>Notes:</strong> ${safeText(order.customer?.notes || '-')}</p>
    <div class="order-items">${order.items.map(item => `<div><span>${safeText(item.name)} × ${item.qty}</span><strong>${money(item.price * item.qty)}</strong></div>`).join('')}</div>
    <p><strong>Subtotal:</strong> ${money(order.subtotal)}<br><strong>Shipping:</strong> ${money(order.shipping)}<br><strong>Total:</strong> ${money(order.total)}</p>`;
  document.getElementById('orderModal').showModal();
}
function deleteOrder(id) {
  if (!confirm('Delete this order?')) return;
  orders = orders.filter(o => o.id !== id);
  saveOrders(orders);
  refreshAll();
}
function setupSettings() {
  document.getElementById('settingsForm').addEventListener('submit', event => {
    event.preventDefault();
    saveSettings({
      storeName: document.getElementById('settingStoreName').value.trim(),
      whatsapp: document.getElementById('settingWhatsapp').value.trim().replace(/[^0-9]/g, ''),
      email: document.getElementById('settingEmail').value.trim(),
      currency: document.getElementById('settingCurrency').value.trim(),
      shipping: Number(document.getElementById('settingShipping').value || 0),
      announcement: document.getElementById('settingAnnouncement').value.trim()
    });
    refreshAll();
    alert('Store settings saved.');
  });
  document.getElementById('credentialsForm').addEventListener('submit', event => {
    event.preventDefault();
    saveSettings({
      adminUser: document.getElementById('settingAdminUser').value.trim(),
      adminPass: document.getElementById('settingAdminPass').value
    });
    refreshAll();
    alert('Admin login updated.');
  });
}
function fillSettings() {
  settings = getSettings();
  document.getElementById('settingStoreName').value = settings.storeName;
  document.getElementById('settingWhatsapp').value = settings.whatsapp;
  document.getElementById('settingEmail').value = settings.email;
  document.getElementById('settingCurrency').value = settings.currency;
  document.getElementById('settingShipping').value = settings.shipping;
  document.getElementById('settingAnnouncement').value = settings.announcement;
  document.getElementById('settingAdminUser').value = settings.adminUser;
  document.getElementById('settingAdminPass').value = settings.adminPass;
}
function setupDataTools() {
  document.getElementById('exportBtn').addEventListener('click', exportOrdersCSV);
  document.getElementById('backupBtn').addEventListener('click', backupData);
  document.getElementById('restoreBtn').addEventListener('click', () => document.getElementById('restoreInput').click());
  document.getElementById('restoreInput').addEventListener('change', restoreData);
  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    if (!confirm('Reset all demo data? This will remove current products, orders, settings, and cart.')) return;
    seedVeloraData(true);
    writeJSON(VF_KEYS.session, true);
    refreshAll();
    alert('Demo data restored.');
  });
}
function exportOrdersCSV() {
  const headers = ['Order ID','Date','Customer','Phone','Items','Subtotal','Shipping','Total','Status'];
  const rows = orders.map(order => [
    order.id,
    new Date(order.createdAt).toLocaleString(),
    order.customer?.name || '',
    order.customer?.phone || '',
    (order.items || []).map(item => `${item.name} x ${item.qty}`).join(' | '),
    order.subtotal,
    order.shipping,
    order.total,
    order.status
  ]);
  const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile('velora-orders.csv', csv, 'text/csv');
}
function backupData() {
  const data = { products: getProducts(), orders: getOrders(), settings: getSettings(), exportedAt: new Date().toISOString() };
  downloadFile('velora-fashion-backup.json', JSON.stringify(data, null, 2), 'application/json');
}
function restoreData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (Array.isArray(data.products)) saveProducts(data.products);
      if (Array.isArray(data.orders)) saveOrders(data.orders);
      if (data.settings) saveSettings(data.settings);
      refreshAll();
      alert('Backup restored successfully.');
    } catch (error) {
      alert('Invalid backup file.');
    }
  };
  reader.readAsText(file);
}
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

initAdmin();
