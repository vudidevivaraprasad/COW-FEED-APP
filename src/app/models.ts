export interface Customer { name: string; mobile: string; village: string; mandal: string; }
export interface OrderItem { productId: string; name: string; quantity: number; }
export interface Order { id: string; customer: Customer; items: OrderItem[]; status: 'pending' | 'delivered'; createdAt: string; deliveredAt?: string; }
export interface OrderPage { orders: Order[]; nextCursor: string | null; }