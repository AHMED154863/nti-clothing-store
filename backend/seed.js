// Seed script for the demo data. Run with: npm run seed
// NOTE: this script resets the demo collections so it can be re-run cleanly.
// The application itself never hard deletes: every delete route sets isDeleted.
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const {
  Category,
  Subcategory,
  Product,
  User,
  Order,
  ContactMessage,
  FAQ,
  PageContent,
  SocialLink
} = require('./models');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nti_store';

// This script wipes the demo collections and recreates the demo accounts, so it
// must never run against a real database by accident, and it must never bring
// back a password that has been published anywhere.
const IS_LOCAL = /(127\.0\.0\.1|localhost)/.test(MONGO_URI);
if (!IS_LOCAL && process.env.SEED_ALLOW_REMOTE !== '1') {
  console.error('seed: refusing to touch a non-local database. Set SEED_ALLOW_REMOTE=1 to override.');
  process.exit(1);
}
const crypto = require('crypto');
// no default password exists anywhere in this repo: each seed generates fresh ones
const ADMIN_PW = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(15).toString('base64url');
const CUSTOMER_PW = process.env.SEED_CUSTOMER_PASSWORD || crypto.randomBytes(15).toString('base64url');

async function run() {
  // a script needs a couple of sockets, not the driver default of 100:
  // this cluster is shared and the alert threshold is on total connections
  await mongoose.connect(MONGO_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 10000 });
  await Promise.all([
    Category.deleteMany({}),
    Subcategory.deleteMany({}),
    Product.deleteMany({}),
    User.deleteMany({}),
    Order.deleteMany({}),
    ContactMessage.deleteMany({}),
    FAQ.deleteMany({}),
    PageContent.deleteMany({}),
    SocialLink.deleteMany({})
  ]);

  // ---------- categories ----------
  const [men, women, kids] = await Category.create([
    { name: 'رجالي', slug: 'men', isVisible: true },
    { name: 'نسائي', slug: 'women', isVisible: true },
    { name: 'أطفال', slug: 'kids', isVisible: true }
  ]);

  const [menShirts, menSweat] = await Subcategory.create([
    { name: 'قمصان', slug: 'men-shirts', category: men._id },
    { name: 'سويت شيرت', slug: 'men-sweatshirts', category: men._id }
  ]);
  const [womenJackets, womenDresses, womenTunics, womenSkirts, womenScarves] = await Subcategory.create([
    { name: 'جاكيتات', slug: 'women-jackets', category: women._id },
    { name: 'فساتين', slug: 'women-dresses', category: women._id },
    { name: 'تونيك', slug: 'women-tunics', category: women._id },
    { name: 'جيبات', slug: 'women-skirts', category: women._id },
    { name: 'أوشحة', slug: 'women-scarves', category: women._id }
  ]);
  const [kidsBoys] = await Subcategory.create([
    { name: 'ملابس أولاد', slug: 'kids-boys', category: kids._id }
  ]);

  // ---------- products ----------
  const products = await Product.create([
    {
      name: 'تيشيرت قطن أبيض',
      slug: 'white-cotton-tshirt',
      description:
        'تيشيرت قطن 100% بقصة مريحة، مناسب للاستخدام اليومي. القماش خفيف وما بيبهظش بعد الغسيل، ومتاح بمقاسات من S لـ XXL.',
      img: '/uploads/tshirt-white.jpg',
      images: [
        '/uploads/tshirt-white.jpg',
        '/uploads/tshirt-white-detail.jpg',
        '/uploads/tshirt-white-close.jpg'
      ],
      price: 349,
      stock: 12,
      isAvailable: true,
      subcategory: menShirts._id,
      season: 'summer',
      isNewArrival: true,
      isBestSeller: true
    },
    {
      name: 'قميص جينز أزرق',
      slug: 'blue-denim-shirt',
      description: 'قميص جينز أزرق بقبة كلاسيكية وجيوب صدر. ينفع للشغل والمناسبات الكاجوال.',
      img: '/uploads/shirt-blue.jpg',
      images: ['/uploads/shirt-blue.jpg', '/uploads/denim-jacket-detail.jpg'],
      price: 549,
      stock: 8,
      isAvailable: true,
      subcategory: menShirts._id,
      season: 'all',
      isNewArrival: false,
      isBestSeller: true
    },
    {
      name: 'هودي رمادي',
      slug: 'grey-hoodie',
      description: 'هودي قطن مبطن من جوه بجيب قدامي وكابوشة. دافي ومريح للبيت والخروج.',
      img: '/uploads/hoodie.jpg',
      price: 649,
      stock: 0,
      isAvailable: true,
      subcategory: menSweat._id,
      season: 'winter',
      isNewArrival: false,
      isBestSeller: false
    },
    {
      name: 'تيشيرت أسود',
      slug: 'black-tshirt',
      description: 'تيشيرت أسود سادة بقماش قطن ثقيل شوية، لونه ثابت وبيتحمل الغسيل المتكرر.',
      img: '/uploads/abaya.jpg',
      price: 299,
      stock: 15,
      isAvailable: true,
      subcategory: menShirts._id,
      season: 'all',
      isNewArrival: false,
      isBestSeller: false
    },
    {
      name: 'تيشيرت أوفرسايز',
      slug: 'oversize-tshirt',
      description: 'تيشيرت أوفرسايز بقصة واسعة وأكمام قصيرة، مناسب للّبس اليومي.',
      img: '/uploads/sweater.jpg',
      price: 399,
      stock: 9,
      isAvailable: true,
      subcategory: menShirts._id,
      season: 'summer',
      isNewArrival: false,
      isBestSeller: false
    },
    {
      name: 'جاكيت زيتي كاجوال',
      slug: 'olive-casual-jacket',
      description: 'جاكيت كاجوال لونه زيتي بجيوب قدامية وقصة مريحة، ينفع في الجو المتوسط.',
      img: '/uploads/denim-jacket.jpg',
      images: [
        '/uploads/denim-jacket.jpg',
        '/uploads/denim-jacket-detail.jpg',
        '/uploads/denim-jacket-close.jpg'
      ],
      price: 899,
      stock: 3,
      isAvailable: true,
      subcategory: womenJackets._id,
      season: 'all',
      isNewArrival: false,
      isBestSeller: true
    },
    {
      name: 'جاكيت بافر شتوي',
      slug: 'puffer-jacket',
      description: 'جاكيت بافر شتوي دافي وخفيف، بيحمي من الهوا وبيتلف في شنطة صغيرة.',
      img: '/uploads/coat.jpg',
      price: 1799,
      stock: 2,
      isAvailable: true,
      subcategory: womenJackets._id,
      season: 'winter',
      isNewArrival: false,
      isBestSeller: true
    },
    {
      name: 'جاكيت جلد أسود',
      slug: 'black-leather-jacket',
      description: 'جاكيت جلد أسود بسحاب أمامي وبطانة ناعمة، قطعة أساسية للّبس المسائي.',
      img: '/uploads/jacket-women.jpg',
      price: 1299,
      stock: 4,
      isAvailable: true,
      subcategory: womenJackets._id,
      season: 'all',
      isNewArrival: true,
      isBestSeller: false
    },
    {
      name: 'فستان صيفي',
      slug: 'summer-dress',
      description: 'فستان صيفي بقماش فيسكوز خفيف وقصة واسعة، مناسب للخروجات النهارية والمناسبات الصغيرة.',
      img: '/uploads/dress.jpg',
      images: ['/uploads/dress.jpg', '/uploads/dress-detail.jpg'],
      price: 1199,
      stock: 5,
      isAvailable: true,
      subcategory: womenDresses._id,
      season: 'summer',
      isNewArrival: true,
      isBestSeller: false
    },
    {
      name: 'بلوزة كاجوال',
      slug: 'casual-blouse',
      description: 'بلوزة كاجوال بقماش خفيف بأكمام قصيرة، تناسب الشغل والخروج.',
      img: '/uploads/blouse.jpg',
      price: 499,
      stock: 9,
      isAvailable: true,
      subcategory: womenTunics._id,
      season: 'all',
      isNewArrival: true,
      isBestSeller: false
    },
    {
      name: 'جيبة بليسيه',
      slug: 'pleated-skirt',
      description: 'جيبة بليسيه بمطاط في الوسط وطول فوق الركبة. خفيفة وبتلف مع الحركة.',
      img: '/uploads/skirt.jpg',
      price: 459,
      stock: 6,
      isAvailable: true,
      subcategory: womenSkirts._id,
      season: 'all',
      isNewArrival: false,
      isBestSeller: false
    },
    {
      name: 'كوفية شتوية',
      slug: 'winter-scarf',
      description: 'كوفية شتوية ناعمة على الرقبة، دافية وخفيفة، وتنفع هدية.',
      img: '/uploads/scarf.jpg',
      price: 199,
      stock: 1,
      isAvailable: true,
      subcategory: womenScarves._id,
      season: 'winter',
      isNewArrival: false,
      isBestSeller: false
    },
    {
      name: 'طقم أطفال صيفي',
      slug: 'kids-summer-set',
      description: 'طقم أطفال صيفي من قطعتين بقماش قطن ناعم، بيتحمل اللعب والغسيل المتكرر.',
      img: '/uploads/kids.jpg',
      price: 249,
      stock: 20,
      isAvailable: true,
      subcategory: kidsBoys._id,
      season: 'summer',
      isNewArrival: true,
      isBestSeller: false
    }
  ]);

  // ---------- users ----------
  const adminPass = await bcrypt.hash(ADMIN_PW, 10);
  const customerPass = await bcrypt.hash(CUSTOMER_PW, 10);
  const admin = await User.create({
    name: 'أحمد زكريا',
    email: 'admin@example.com',
    phone: '01001234567',
    password: adminPass,
    role: 'admin'
  });
  const customer = await User.create({
    name: 'سارة محمد',
    email: 'customer@example.com',
    phone: '01122334455',
    password: customerPass,
    role: 'user',
    addresses: [
      { street: 'شارع عباس العقاد، مدينة نصر، القاهرة', apartment: 'عمارة 12 - الدور 3', isDefault: true }
    ]
  });

  // ---------- orders ----------
  await Order.create([
    {
      userId: customer._id,
      items: [
        { productId: products[0]._id, name: products[0].name, quantity: 1, price: 349 },
        { productId: products[1]._id, name: products[1].name, quantity: 1, price: 549 }
      ],
      address: 'شارع عباس العقاد، مدينة نصر، القاهرة',
      phone: '01122334455',
      total: 898,
      status: 'Pending'
    },
    {
      userId: customer._id,
      items: [{ productId: products[1]._id, name: products[1].name, quantity: 2, price: 549 }],
      address: 'شارع عباس العقاد، مدينة نصر، القاهرة',
      phone: '01122334455',
      total: 1098,
      status: 'Delivered'
    }
  ]);

  // ---------- contact messages ----------
  await ContactMessage.create([
    {
      name: 'نور الدين',
      email: 'nour@example.com',
      phone: '01099887766',
      message: 'عايز أعرف لو فيه مقاس L من الجاكيت الجينز.',
      status: 'unseen'
    },
    {
      name: 'دعاء صلاح',
      email: 'doaa@example.com',
      phone: '01233445566',
      message: 'استفسار عن سياسة الاستبدال.',
      status: 'seen'
    }
  ]);

  // ---------- the rest of the catalogue (same photo set, different framing) ----------
  // TODO: the demo photos are a small set of real garment shots reused with
  // different crops; replace them with the shop's own photos before going live.
  const extra = require('./data/extra-products.json');
  for (const item of extra) {
    const sub = await Subcategory.findOne({ slug: item.subcategorySlug, isDeleted: false });
    if (!sub) continue;
    await Product.create({
      name: item.name,
      slug: item.slug,
      description: item.description,
      img: item.img,
      images: [item.img],
      price: item.price,
      stock: item.stock,
      isAvailable: true,
      subcategory: sub._id,
      season: item.season,
      isNewArrival: !!item.isNewArrival,
      isBestSeller: !!item.isBestSeller
    });
  }

  // ---------- FAQ ----------
  await FAQ.create([
    { question: 'الشحن بياخد قد إيه؟', answer: 'الشحن داخل القاهرة والجيزة من يومين لثلاثة أيام عمل.' },
    { question: 'ينفع أستبدل المقاس؟', answer: 'أيوه، الاستبدال متاح خلال 14 يوم من الاستلام بشرط المنتج يكون بحالته.' },
    { question: 'الدفع إزاي؟', answer: 'الدفع كاش عند الاستلام داخل القاهرة والجيزة.' },
    { question: 'بتشحنوا للمحافظات؟', answer: 'بنشحن لجميع المحافظات عن طريق شركة شحن، والتكلفة بتتحدد حسب المحافظة.' }
  ]);

  // ---------- page content (no hardcoded text in the frontend) ----------
  await PageContent.create([
    {
      key: 'home',
      title: 'ملابس تليق بيومك',
      content:
        'تشكيلة ملابس رجالي ونسائي وأطفال بقماش مريح وأسعار في المتناول. اختار من الجديد أو الأكثر مبيعاً، وأطلب لحد باب البيت.'
    },
    {
      key: 'about',
      title: 'عن المتجر',
      content:
        'متجر ملابس مصري بيقدّم قطع أساسية بسيطة بجودة مضمونة. بنختار القماش بنفسنا وبنشتغل على مقاسات تناسب الجسم المصري.'
    },
    {
      key: 'terms',
      title: 'الشروط والأحكام',
      content:
        'الأسعار المعروضة نهائية وتشمل الضريبة. الاستبدال متاح خلال 14 يوم من الاستلام. الاسترجاع متاح لو المنتج به عيب تصنيع. الطلب يتحول لحالة التحضير خلال 24 ساعة من تأكيده.'
    },
    {
      key: 'contact',
      title: 'تواصل معنا',
      content: 'كلمنا من 10 الصبح لـ 8 بالليل طول أيام الأسبوع، أو ابعت رسالة من الفورم وهنرد عليك في نفس اليوم.'
    },
    {
      key: 'product-notes',
      title: 'ملاحظات المنتج',
      content:
        'الدفع كاش عند الاستلام داخل القاهرة والجيزة.\nالاستبدال متاح خلال 14 يوم من الاستلام.\nالشحن من يومين لثلاثة أيام عمل.'
    },
    {
      // four lines, in this order: full up label, full down label, short up label,
      // short down label. {from} and {to} are replaced with the two prices.
      key: 'price-change-labels',
      title: 'علامات تغيير السعر',
      content:
        'السعر زاد من {from} لـ {to} ج.م\nالسعر قل من {from} لـ {to} ج.م\nالسعر زاد\nالسعر قل'
    },
    {
      // search box suggestions: first line is the "see all results" entry, the
      // second is the empty state. {q} is replaced with what the customer typed.
      key: 'search-suggest',
      title: 'اقتراحات البحث',
      content: 'شوف كل النتائج عن «{q}»\nمفيش نتائج لـ «{q}»'
    },
    { key: 'current-season', title: 'الموسم الحالي', content: 'all' }
  ]);

  // ---------- social links ----------
  await SocialLink.create([
    { platform: 'فيسبوك', url: 'https://facebook.com' },
    { platform: 'إنستجرام', url: 'https://instagram.com' },
    { platform: 'واتساب', url: 'https://wa.me/201000000000' }
  ]);

  console.log('Seed done');
  if (IS_LOCAL) {
    // local development only: show the generated passwords once, they are not stored anywhere else
    console.log('demo admin:    admin@example.com / ' + ADMIN_PW);
    console.log('demo customer: customer@example.com / ' + CUSTOMER_PW);
  } else {
    // never print a password for a remote database; reset it through the admin UI instead
    console.log('remote seed: demo passwords come from SEED_ADMIN_PASSWORD / SEED_CUSTOMER_PASSWORD and are not printed');
  }
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
