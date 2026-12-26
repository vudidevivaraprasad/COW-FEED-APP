import { CurrencyPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ArrowDown, ArrowRight, Check, CheckCircle2, Leaf, LucideAngularModule, Minus, Plus, ShoppingBag, Sprout, Truck } from 'lucide-angular';
import { ApiService } from './api.service';
import { Customer, Product } from './models';

interface StoreProduct extends Product {
  quantity: number;
  style: string;
  imageIndex: number;
}

@Component({
  selector: 'app-shop', standalone: true, imports: [FormsModule, CurrencyPipe, LucideAngularModule],
  templateUrl: './shop.component.html', styleUrl: './shop.component.css',
})
export class ShopComponent implements OnInit {
  readonly icons = { ArrowDown, ArrowRight, Check, CheckCircle2, Leaf, Minus, Plus, ShoppingBag, Sprout, Truck };
  readonly artStyles = ['feed', 'calcu', 'mineral'];
  products: StoreProduct[] = [];
  customer: Customer = { name: '', mobile: '', village: '', mandal: '' };
  catalogLoading = true;
  catalogError = '';
  sending = false;
  submitted = false;
  error = '';
  orderId = '';
  notificationWarning = '';

  constructor(private api: ApiService, private changeDetector: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> {
    try {
      const result = await this.api.listProducts();
      this.products = result.products.map((product, index) => ({
        ...product,
        stock: product.stock ?? 0,
        images: product.images ?? [],
        quantity: 0,
        style: this.artStyles[index % this.artStyles.length],
        imageIndex: 0,
      }));
    } catch (error) {
      this.catalogError = error instanceof Error ? error.message : 'Could not load products.';
    } finally {
      this.catalogLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  get total(): number { return this.products.reduce((sum, product) => sum + (Number.isInteger(product.quantity) && product.quantity > 0 ? product.quantity : 0), 0); }
  get totalPricePaise(): number { return this.products.reduce((sum, product) => sum + product.pricePaise * (Number.isInteger(product.quantity) && product.quantity > 0 ? product.quantity : 0), 0); }
  change(product: typeof this.products[number], delta: number): void { product.quantity = Math.max(0, Math.min(999, product.stock, (Number(product.quantity) || 0) + delta)); }
  moveProductImage(product: StoreProduct, delta: number): void {
    if (product.images.length > 1) product.imageIndex = (product.imageIndex + delta + product.images.length) % product.images.length;
  }

  async submit(form: NgForm): Promise<void> {
    this.submitted = true;
    this.error = '';
    this.notificationWarning = '';
    if (form.invalid || !this.total || this.products.some((product) => !Number.isInteger(product.quantity) || product.quantity < 0 || product.quantity > 999 || product.quantity > product.stock)) {
      this.error = 'Please select an available quantity and complete all delivery details.';
      return;
    }
    this.sending = true;
    try {
      const customer = { ...this.customer };
      const items = this.products.filter((product) => product.quantity > 0).map((product) => ({ productId: product.id, quantity: product.quantity }));
      const result = await this.api.placeOrder(customer, items);
      this.orderId = result.id;
      this.products.forEach((product) => product.quantity = 0);
      this.customer = { name: '', mobile: '', village: '', mandal: '' };
      this.submitted = false;
      form.resetForm(this.customer);
      try {
        await this.api.sendOrderEmail(result.id);
      } catch (notificationError) {
        console.error('Order email notification failed.', notificationError);
        this.notificationWarning = 'Your order was saved, but the email notification could not be sent. Please contact the store with your order reference; do not place the order again.';
      }
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not place your order.';
    } finally { this.sending = false; this.changeDetector.markForCheck(); }
  }
}