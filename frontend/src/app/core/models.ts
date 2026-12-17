export interface Category {
  _id: string;
  name: string;
  slug: string;
  isVisible?: boolean;
  subcategoriesCount?: number;
}

export interface Subcategory {
  _id: string;
  name: string;
  slug: string;
  category?: { name: string; slug: string } | string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  img: string;
  images?: string[];
  price: number;
  previousPrice?: number | null;
  priceChangedAt?: string | null;
  stock: number;
  isAvailable: boolean;
  season: 'winter' | 'summer' | 'all';
  isNewArrival: boolean;
  isBestSeller: boolean;
  subcategory?: { name: string; slug: string; category?: { name: string; slug: string } };
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  img: string;
  quantity: number;
  savedPrice: number;
  currentPrice: number;
  isPriceChanged: boolean;
  isMoreExpensive: boolean;
  stock: number;
  isAvailable: boolean;
  lineTotal: number;
}

export interface Address {
  _id?: string;
  street: string;
  apartment: string;
  isDefault: boolean;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'user';
  addresses: Address[];
}

export interface OrderItem {
  productId: string;
  name?: string;
  quantity: number;
  price: number;
}

export interface Order {
  _id: string;
  userId?: string | { _id: string; name: string; email: string; phone: string };
  items: OrderItem[];
  address: string;
  phone: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'unseen' | 'seen';
  createdAt: string;
}

export interface Faq {
  _id: string;
  question: string;
  answer: string;
}

export interface PageContent {
  _id?: string;
  key: string;
  title: string;
  content: string;
}

export interface SocialLink {
  _id: string;
  platform: string;
  url: string;
}

export const ORDER_STATUSES = [
  'Pending',
  'Preparing',
  'Shipped',
  'Delivered',
  'Rejected',
  'Cancelled by Admin',
  'Cancelled by User',
  'Refund'
];

export const STATUS_LABELS: { [key: string]: string } = {
  Pending: 'قيد الانتظار',
  Preparing: 'بيتجهز',
  Shipped: 'اتشحن',
  Delivered: 'اتسلم',
  Rejected: 'مرفوض',
  'Cancelled by Admin': 'ملغي من الإدارة',
  'Cancelled by User': 'ملغي من العميل',
  Refund: 'اترجّع'
};
