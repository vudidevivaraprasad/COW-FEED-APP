export interface Customer { name: string; mobile: string; village: string; mandal: string; }
export type ProductStatus = 'active' | 'inactive';
export interface Product {
  id: string;
  name: string;
  description: string;
  packageLabel: string;
  size: number;
  sizeUnit: string;
  pricePaise: number;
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