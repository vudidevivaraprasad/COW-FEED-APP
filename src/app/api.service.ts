import { Injectable } from '@angular/core';
import { config } from './config';
import { Customer, OrderItem, OrderPage, Product, ProductInput } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    if (config.apiUrl.startsWith('YOUR_')) throw new Error('The store is not configured yet. Please contact the store owner.');
    let response: Response;
    try {
      response = await fetch(`${config.apiUrl.replace(/\/$/, '')}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers },
      });
    } catch {
      throw new Error('Could not connect. Please check your connection and try again.');
    }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.message || (response.status === 401 ? 'Your session has expired. Please sign in again.' : 'Something went wrong. Please try again.'));
    return body as T;
  }

  placeOrder(customer: Customer, items: { productId: string; quantity: number }[]): Promise<{ id: string; items: OrderItem[]; totalPaise: number }> {
    return this.request('/orders', { method: 'POST', body: JSON.stringify({ customer, items }) });
  }

  sendEmailFallback(orderId: string): Promise<{ message: string }> {
    return this.request(`/orders/${encodeURIComponent(orderId)}/email-fallback`, { method: 'POST' });
  }

  listProducts(): Promise<{ products: Product[] }> {
    return this.request('/products');
  }

  listAdminProducts(token: string): Promise<{ products: Product[] }> {
    return this.request('/admin/products', { headers: { Authorization: `Bearer ${token}` } });
  }

  createProduct(product: ProductInput, token: string): Promise<{ product: Product }> {
    return this.request('/admin/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(product),
    });
  }

  updateProduct(id: string, product: ProductInput, token: string): Promise<{ product: Product }> {
    return this.request(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(product),
    });
  }

  listOrders(status: string, token: string, cursor?: string): Promise<OrderPage> {
    const params = new URLSearchParams({ status });
    if (cursor) params.set('cursor', cursor);
    return this.request(`/admin/orders?${params}`, { headers: { Authorization: `Bearer ${token}` } });
  }

  markDelivered(id: string, token: string): Promise<unknown> {
    return this.request(`/admin/orders/${encodeURIComponent(id)}/delivered`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
  }
}