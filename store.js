const VF_KEYS = {
  products: 'velora_products_v1',
  orders: 'velora_orders_v1',
  settings: 'velora_settings_v1',
  cart: 'velora_cart_v1',
  session: 'velora_admin_session_v1'
};

const DEFAULT_PRODUCTS = [
  { id:'P1001', name:'Luxe Satin Shirt', category:'Women', price:7900, stock:18, badge:'New', image:'assets/satin-shirt.svg', description:'Soft satin finish shirt with a premium evening look and relaxed fit.' },
  { id:'P1002', name:'Oversized Street Tee', category:'Streetwear', price:3900, stock:32, badge:'Hot', image:'assets/street-tee.svg', description:'Modern oversized tee made for casual streetwear styling.' },
  { id:'P1003', name:'Classic Denim Jacket', category:'Men', price:14900, stock:11, badge:'Featured', image:'assets/denim-jacket.svg', description:'Durable denim jacket with clean stitching and timeless blue tone.' },
  { id:'P1004', name:'Emerald Maxi Dress', category:'Women', price:16900, stock:9, badge:'Limited', image:'assets/emerald-dress.svg', description:'Elegant maxi dress with emerald inspired luxury styling.' },
  { id:'P1005', name:'Urban Cargo Pants', category:'Streetwear', price:9900, stock:15, badge:'Trending', image:'assets/cargo-pants.svg', description:'Utility cargo pants with street-ready pockets and comfortable fit.' },
  { id:'P1006', name:'Minimal Cloud Hoodie', category:'Streetwear', price:11900, stock:20, badge:'Best Seller', image:'assets/minimal-hoodie.svg', description:'Soft premium hoodie with minimal branding and daily comfort.' },
  { id:'P1007', name:'Gold Accent Watch', category:'Accessories', price:8900, stock:7, badge:'Premium', image:'assets/gold-watch.svg', description:'Classy gold accent watch to complete formal and casual outfits.' },
  { id:'P1008', name:'Luxury Mini Handbag', category:'Accessories', price:12900, stock:6, badge:'Luxury', image:'assets/lux-handbag.svg', description:'Compact handbag with a luxury-inspired silhouette and polished finish.' },
  { id:'P1009', name:'Soft Linen Co-ord Set', category:'Women', price:13900, stock:13, badge:'Fresh', image:'assets/linen-set.svg', description:'Breathable linen set for resort, travel, and modern casual wear.' },
  { id:'P1010', name:'Nova Runner Sneakers', category:'Shoes', price:15900, stock:14, badge:'New Drop', image:'assets/sneakers.svg', description:'Comfortable fashion sneakers with a clean futuristic streetwear design.' },
  { id:'P1011', name:'Formal Slim Blazer', category:'Men', price:19900, stock:5, badge:'Low Stock', image:'assets/formal-blazer.svg', description:'Sharp slim-fit blazer for formal events, office, and premium styling.' },
  { id:'P1012', name:'Signature Silk Scarf', category:'Accessories', price:4900, stock:22, badge:'Gift', image:'assets/silk-scarf.svg', description:'Lightweight silk-style scarf with colorful statement appeal.' }
];

const DEFAULT_SETTINGS = {
  storeName: 'Velora Fashion Store',
  whatsapp: '94712345678',
  email: 'hello@velorastore.lk',
  currency: 'LKR',
  shipping: 500,
  announcement: 'Free delivery for selected Colombo orders this week.',
  adminUser: 'admin',
  adminPass: 'admin123'
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn('Storage read failed', key, error);
    return fallback;
  }
}
function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function seedVeloraData(force = false) {
  if (force || !localStorage.getItem(VF_KEYS.products)) writeJSON(VF_KEYS.products, DEFAULT_PRODUCTS);
  if (force || !localStorage.getItem(VF_KEYS.orders)) writeJSON(VF_KEYS.orders, []);
  if (force || !localStorage.getItem(VF_KEYS.settings)) writeJSON(VF_KEYS.settings, DEFAULT_SETTINGS);
  if (force || !localStorage.getItem(VF_KEYS.cart)) writeJSON(VF_KEYS.cart, []);
}
function getProducts() { seedVeloraData(); return readJSON(VF_KEYS.products, []); }
function saveProducts(products) { writeJSON(VF_KEYS.products, products); }
function getOrders() { seedVeloraData(); return readJSON(VF_KEYS.orders, []); }
function saveOrders(orders) { writeJSON(VF_KEYS.orders, orders); }
function getSettings() { seedVeloraData(); return { ...DEFAULT_SETTINGS, ...readJSON(VF_KEYS.settings, {}) }; }
function saveSettings(settings) { writeJSON(VF_KEYS.settings, { ...getSettings(), ...settings }); }
function getCart() { seedVeloraData(); return readJSON(VF_KEYS.cart, []); }
function saveCart(cart) { writeJSON(VF_KEYS.cart, cart); }
function money(value) {
  const settings = getSettings();
  return `${settings.currency} ${Number(value || 0).toLocaleString('en-LK')}`;
}
function uid(prefix = 'ID') {
  return `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
function calcOrderTotals(items) {
  const products = getProducts();
  const subtotal = items.reduce((sum, item) => {
    const product = products.find(p => p.id === item.productId) || item.product || {};
    return sum + Number(product.price || item.price || 0) * Number(item.qty || 0);
  }, 0);
  const shipping = items.length ? Number(getSettings().shipping || 0) : 0;
  return { subtotal, shipping, total: subtotal + shipping };
}
function safeText(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
}
