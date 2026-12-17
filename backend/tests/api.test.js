// API tests for the endpoints that matter: catalogue and filters, auth, cart and
// ordering. They run against a throwaway database (nti_store_test) and the real
// Express app on a random port, so no extra test packages are needed.
//
//   npm test        (needs a running MongoDB; set MONGO_URI to override)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
// fixture-only passwords for the throwaway test database; they are not used anywhere else
const ADMIN_PW = 'fixture-admin-' + Math.random().toString(36).slice(2);
const CUSTOMER_PW = 'fixture-customer-' + Math.random().toString(36).slice(2);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nti_store_test';
process.env.MONGO_URI = MONGO_URI;

const app = require('../app');
const { Category, Subcategory, Product, User, Order } = require('../models');
const bcrypt = require('bcrypt');

let server;
let base;
let adminToken;
let userToken;
let productId;
let secondProductId;

async function api(path, options = {}) {
  const res = await fetch(base + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: 'Bearer ' + options.token } : {}),
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch (e) {
    body = { raw: text };
  }
  return { status: res.status, body };
}

before(async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();

  const men = await Category.create({ name: 'رجالي', slug: 'men' });
  const women = await Category.create({ name: 'نسائي', slug: 'women' });
  const shirts = await Subcategory.create({ name: 'قمصان', slug: 'men-shirts', category: men._id });
  const dresses = await Subcategory.create({ name: 'فساتين', slug: 'women-dresses', category: women._id });

  const first = await Product.create({
    name: 'تيشيرت قطن أبيض',
    slug: 'white-cotton-tshirt',
    description: 'تيشيرت قطن مريح للاستخدام اليومي',
    img: '/uploads/tshirt-white.jpg',
    price: 349,
    stock: 5,
    subcategory: shirts._id
  });
  const second = await Product.create({
    name: 'فستان صيفي',
    slug: 'summer-dress',
    description: 'فستان خفيف بقماش كتان',
    img: '/uploads/dress.jpg',
    price: 1199,
    stock: 2,
    subcategory: dresses._id
  });
  productId = String(first._id);
  secondProductId = String(second._id);

  await User.create({
    name: 'أدمن تجربة',
    email: 'admin@test.local',
    phone: '01000000000',
    password: await bcrypt.hash(ADMIN_PW, 10),
    role: 'admin'
  });
  await User.create({
    name: 'عميل تجربة',
    email: 'customer@test.local',
    phone: '01111111111',
    password: await bcrypt.hash(CUSTOMER_PW, 10),
    role: 'user'
  });

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('catalogue: the products list is paginated', async () => {
  const res = await api('/products?limit=1&page=1');
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.total, 2);
  assert.equal(res.body.pages, 2);
});

test('catalogue: search matches the name and the description', async () => {
  const byName = await api('/products?search=' + encodeURIComponent('فستان'));
  assert.equal(byName.body.total, 1);
  assert.equal(byName.body.products[0].slug, 'summer-dress');

  // "كتان" is only in the description of that product
  const byDescription = await api('/products?search=' + encodeURIComponent('كتان'));
  assert.equal(byDescription.body.total, 1);
  assert.equal(byDescription.body.products[0].slug, 'summer-dress');
});

test('catalogue: filtering by category and subcategory', async () => {
  const byCategory = await api('/products?category=men');
  assert.equal(byCategory.body.total, 1);
  assert.equal(byCategory.body.products[0].slug, 'white-cotton-tshirt');

  const bySub = await api('/products?subcategory=women-dresses');
  assert.equal(bySub.body.total, 1);
  assert.equal(bySub.body.products[0].slug, 'summer-dress');
});

test('catalogue: the typeahead suggests products by name or description', async () => {
  const res = await api('/products/suggest?q=' + encodeURIComponent('قطن'));
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.products[0].slug, 'white-cotton-tshirt');

  const short = await api('/products/suggest?q=ق');
  assert.equal(short.body.products.length, 0, 'one letter is not enough to suggest');
});

test('auth: register, login and the current user', async () => {
  const registered = await api('/auth/register', {
    method: 'POST',
    body: { name: 'مستخدم جديد', email: 'new@test.local', phone: '01234567890', password: 'New@12345' }
  });
  assert.equal(registered.status, 201);
  assert.ok(registered.body.token);

  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'customer@test.local', password: CUSTOMER_PW }
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  assert.equal(login.body.user.role, 'user');
  userToken = login.body.token;

  const me = await api('/auth/me', { token: userToken });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'customer@test.local');

  const wrong = await api('/auth/login', {
    method: 'POST',
    body: { email: 'customer@test.local', password: 'wrong-password' }
  });
  assert.equal(wrong.status, 401);
});

test('auth: the admin logs in and the dashboard answers', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: ADMIN_PW }
  });
  assert.equal(login.status, 200);
  adminToken = login.body.token;

  const stats = await api('/admin/stats', { token: adminToken });
  assert.equal(stats.status, 200);
  assert.equal(stats.body.productsCount, 2);
  assert.equal(stats.body.usersCount, 3);
  assert.ok(!('pendingTestimonials' in stats.body), 'reviews were removed from the dashboard');
});

test('cart: adding, reading and the price-change flag', async () => {
  const add = await api('/cart/add', {
    method: 'POST',
    token: userToken,
    body: { productId, quantity: 2 }
  });
  assert.equal(add.status, 200);
  assert.equal(add.body.items.length, 1);
  assert.equal(add.body.items[0].savedPrice, 349);
  assert.equal(add.body.items[0].isPriceChanged, false);

  // the admin raises the price, and the cart shows the change
  const raised = await api('/admin/products/white-cotton-tshirt', {
    method: 'PUT',
    token: adminToken,
    body: { price: 399 }
  });
  assert.equal(raised.status, 200);
  assert.equal(raised.body.product.previousPrice, 349);

  const cart = await api('/cart', { token: userToken });
  assert.equal(cart.body.items[0].isPriceChanged, true);
  assert.equal(cart.body.items[0].isMoreExpensive, true);
  assert.equal(cart.body.items[0].currentPrice, 399);

  // and the product itself carries the flag for the storefront
  const product = await api('/products/white-cotton-tshirt');
  assert.equal(product.body.product.previousPrice, 349);
  assert.ok(product.body.product.priceChangedAt);
});

test('cart: an admin account cannot shop', async () => {
  const res = await api('/cart/add', {
    method: 'POST',
    token: adminToken,
    body: { productId, quantity: 1 }
  });
  assert.equal(res.status, 403);
});

test('orders: a guest is refused, a signed-in customer orders', async () => {
  const stockBefore = (await api('/products/white-cotton-tshirt')).body.product.stock;

  const guest = await api('/orders', {
    method: 'POST',
    body: { items: [{ productId, quantity: 1 }], address: 'شارع 9', phone: '01000000000' }
  });
  assert.equal(guest.status, 401);

  const order = await api('/orders', {
    method: 'POST',
    token: userToken,
    body: { items: [{ productId, quantity: 2 }], address: 'شارع عباس العقاد، مدينة نصر', phone: '01111111111' }
  });
  assert.equal(order.status, 201);
  assert.equal(order.body.order.total, 798); // 399 x 2, the price at purchase time
  assert.equal(order.body.order.address, 'شارع عباس العقاد، مدينة نصر');
  assert.equal(order.body.order.phone, '01111111111');

  const stockAfter = (await api('/products/white-cotton-tshirt')).body.product.stock;
  assert.equal(stockAfter, stockBefore - 2, 'stock is only taken on a real order');

  const cart = await api('/cart', { token: userToken });
  assert.equal(cart.body.items.length, 0, 'the cart is emptied after ordering');

  const mine = await api('/orders/mine', { token: userToken });
  assert.equal(mine.body.orders.length, 1);

  const stored = await Order.findById(order.body.order._id);
  assert.equal(stored.items[0].price, 399, 'the order keeps its own price snapshot');
});

test('orders: an admin account cannot order', async () => {
  const res = await api('/orders', {
    method: 'POST',
    token: adminToken,
    body: { items: [{ productId, quantity: 1 }], address: 'شارع 9', phone: '01000000000' }
  });
  assert.equal(res.status, 403);
});
