// ===== Mongoose models for the NTI e-commerce store =====
// Every model that the specification says must be soft deleted carries
// isDeleted: false and is never removed from the database with findByIdAndDelete.
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const slugify = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\u0621-\u064Aa-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

// ---------- Category ----------
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    isDeleted: { type: Boolean, default: false },
    isVisible: { type: Boolean, default: true }
  },
  { timestamps: true }
);
categorySchema.pre('validate', function (next) {
  if (!this.slug && this.name) this.slug = slugify(this.name);
  next();
});

// ---------- Subcategory ----------
const subcategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);
subcategorySchema.pre('validate', function (next) {
  if (!this.slug && this.name) this.slug = slugify(this.name);
  next();
});

// ---------- Product ----------
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: '' },
    // img stays the card/listing image and is always images[0]; the product page
    // shows the whole list as a gallery
    img: { type: String, default: '' },
    images: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    // The price before the last admin change, so the storefront can show that the
    // price went up (red) or down (green). The next price change overwrites it.
    previousPrice: { type: Number, default: null },
    priceChangedAt: { type: Date, default: null },
    stock: { type: Number, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true },
    subcategory: { type: Schema.Types.ObjectId, ref: 'Subcategory', required: true },
    season: { type: String, enum: ['winter', 'summer', 'all'], default: 'all' },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);
productSchema.pre('validate', function (next) {
  if (!this.slug && this.name) this.slug = slugify(this.name);
  next();
});
productSchema.index({ name: 'text', description: 'text' });

// ---------- User ----------
const addressSchema = new Schema(
  {
    street: { type: String, required: true },
    apartment: { type: String, default: '' },
    isDefault: { type: Boolean, default: false }
  },
  { _id: true }
);

// TODO: the specification lists the User fields but not the cart, while the cart
// rules require a logged-in cart in the database so the guest cart can be merged
// into it on login. `cart` is the field added for that requirement.
const cartItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, default: 1, min: 1 },
    // price at the moment the item was added to the cart
    price: { type: Number, required: true }
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true }, // always String, never Number
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'user'], default: 'user' },
    addresses: [addressSchema],
    cart: [cartItemSchema],
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// ---------- Order ----------
const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, default: '' }, // snapshot so an old order stays readable
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true } // price snapshot at purchase time
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    items: [orderItemSchema],
    address: { type: String, required: true }, // String snapshot, never Number
    phone: { type: String, required: true }, // String snapshot, never Number
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        'Pending',
        'Preparing',
        'Shipped',
        'Delivered',
        'Rejected',
        'Cancelled by Admin',
        'Cancelled by User',
        'Refund'
      ],
      default: 'Pending'
    }
  },
  { timestamps: true }
);

// ---------- ContactMessage ----------
const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, default: '' },
    message: { type: String, required: true },
    status: { type: String, enum: ['unseen', 'seen'], default: 'unseen' }
  },
  { timestamps: true }
);

// ---------- FAQ ----------
const faqSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// ---------- PageContent ----------
const pageContentSchema = new Schema(
  {
    key: { type: String, required: true, unique: true }, // e.g. home, terms, about
    title: { type: String, default: '' },
    content: { type: String, default: '' }
  },
  { timestamps: true }
);

// ---------- SocialLink ----------
const socialLinkSchema = new Schema(
  {
    platform: { type: String, required: true },
    url: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = {
  slugify,
  Category: mongoose.model('Category', categorySchema),
  Subcategory: mongoose.model('Subcategory', subcategorySchema),
  Product: mongoose.model('Product', productSchema),
  User: mongoose.model('User', userSchema),
  Order: mongoose.model('Order', orderSchema),
  ContactMessage: mongoose.model('ContactMessage', contactMessageSchema),
  FAQ: mongoose.model('FAQ', faqSchema),
  PageContent: mongoose.model('PageContent', pageContentSchema),
  SocialLink: mongoose.model('SocialLink', socialLinkSchema)
};
