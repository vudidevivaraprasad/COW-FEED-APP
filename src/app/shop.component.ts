import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ArrowDown, ArrowRight, Check, CheckCircle2, Leaf, LucideAngularModule, Minus, Plus, ShoppingBag, Sprout, Truck } from 'lucide-angular';
import { ApiService } from './api.service';
import { MailService } from './mail.service';
import { Customer } from './models';

@Component({
  selector: 'app-shop', standalone: true, imports: [FormsModule, LucideAngularModule],
  templateUrl: './shop.component.html',
})
export class ShopComponent {
  readonly icons = { ArrowDown, ArrowRight, Check, CheckCircle2, Leaf, Minus, Plus, ShoppingBag, Sprout, Truck };
  readonly products = [
    { id: 'cow-feed', name: 'Cow Feed', subtitle: 'EVERYDAY NUTRITION', description: 'A dependable feed for your cattle.', unit: 'BAGS', quantity: 0, style: 'feed' },
    { id: 'calcu-liquid', name: 'Calcu Liquid', subtitle: 'DAILY SUPPLEMENT', description: 'Liquid calcium for your herd.', unit: 'BOTTLES', quantity: 0, style: 'calcu' },
    { id: 'mineral-mixture', name: 'Mineral Mixture', subtitle: 'ESSENTIAL MINERALS', description: 'A little extra support, every day.', unit: 'PACKS', quantity: 0, style: 'mineral' },
  ];
  customer: Customer = { name: '', mobile: '', village: '', mandal: '' };
  sending = false;
  submitted = false;
  error = '';
  orderId = '';
  notificationWarning = '';

  constructor(private api: ApiService, private mail: MailService, private changeDetector: ChangeDetectorRef) {}

  get total(): number { return this.products.reduce((sum, product) => sum + (Number.isInteger(product.quantity) && product.quantity > 0 ? product.quantity : 0), 0); }
  change(product: typeof this.products[number], delta: number): void { product.quantity = Math.max(0, Math.min(999, (Number(product.quantity) || 0) + delta)); }

  async submit(form: NgForm): Promise<void> {
    this.submitted = true;
    this.error = '';
    this.notificationWarning = '';
    if (form.invalid || !this.total || this.products.some((product) => !Number.isInteger(product.quantity) || product.quantity < 0 || product.quantity > 999)) {
      this.error = 'Please select at least one product and complete all delivery details.';
      return;
    }
    this.sending = true;
    try {
      const customer = { ...this.customer };
      const items = this.products.filter((product) => product.quantity > 0).map((product) => ({ productId: product.id, name: product.name, quantity: product.quantity }));
      const result = await this.api.placeOrder(customer, items.map(({ productId, quantity }) => ({ productId, quantity })));
      this.orderId = result.id;
      this.products.forEach((product) => product.quantity = 0);
      this.customer = { name: '', mobile: '', village: '', mandal: '' };
      this.submitted = false;
      form.resetForm(this.customer);
      try {
        await this.mail.sendOrder(result.id, customer, items);
      } catch {
        this.notificationWarning = 'Your order was saved, but the email notification could not be sent. Please contact the store with your order reference; do not place the order again.';
      }
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not place your order.';
    } finally { this.sending = false; this.changeDetector.markForCheck(); }
  }
}