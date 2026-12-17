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
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: '' },
    img: { type: String, default: '' },
    images: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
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
const addressSchema = new Schema(
  {
    street: { type: String, required: true },
    apartment: { type: String, default: '' },
    isDefault: { type: Boolean, default: false }
  },
  { _id: true }
);
const cartItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, default: 1, min: 1 },
    price: { type: Number, required: true }
  },
  { _id: false }
);
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'user'], default: 'user' },
    addresses: [addressSchema],
    cart: [cartItemSchema],
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);
const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true }
  },
  { _id: false }
);
const orderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    items: [orderItemSchema],
    address: { type: String, required: true },
    phone: { type: String, required: true },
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
const faqSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);
const pageContentSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, default: '' },
    content: { type: String, default: '' }
  },
  { timestamps: true }
);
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
