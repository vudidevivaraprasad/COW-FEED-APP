export interface Customer { name: string; mobile: string; village: string; mandal: string; }
export type ProductStatus = 'active' | 'inactive';
export interface ProductImage { id: string; url: string; }
export interface ProductImageInput { id?: string; data?: string; contentType?: string; }
export interface Product {
  id: string;
  name: string;
  description: string;
  packageLabel: string;
  size: number;
  sizeUnit: string;
  pricePaise: number;
  stock: number;
  images: ProductImage[];
  status: ProductStatus;
  createdAt?: string;
  updatedAt?: string;
}
export interface ProductInput {
  name: string;
  description: string;
  packageLabel: string;
  size: number;
  sizeUnit: string;
  price: number;
  stock: number;
  images: ProductImageInput[];
  status: ProductStatus;
}
export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  size?: number;
  sizeUnit?: string;
  packageLabel?: string;
  unitPricePaise?: number;
  lineTotalPaise?: number;
}
export interface Order {
  id: string;
  customer: Customer;
  items: OrderItem[];
  totalPaise?: number;
  status: 'pending' | 'delivered';
  createdAt: string;
  deliveredAt?: string;
}
export interface OrderPage { orders: Order[]; nextCursor: string | null; }