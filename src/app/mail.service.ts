import { Injectable } from '@angular/core';
import emailjs from '@emailjs/browser';
import { config } from './config';
import { Customer, OrderItem } from './models';

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

@Injectable({ providedIn: 'root' })
export class MailService {
  async sendOrder(orderId: string, customer: Customer, items: OrderItem[], totalPaise: number): Promise<void> {
    const { serviceId, templateId, publicKey } = config.emailjs;
    if (!serviceId || !templateId || !publicKey || [serviceId, templateId, publicKey].some((value) => value.startsWith('YOUR_'))) {
      throw new Error('EmailJS is not configured.');
    }
    const formatPrice = (paise: number) => rupeeFormatter.format(paise / 100);
    await emailjs.send(serviceId, templateId, {
      subject: 'New feed order',
      order_id: orderId,
      customer_name: customer.name.trim(),
      mobile: customer.mobile.trim(),
      village: customer.village.trim(),
      mandal: customer.mandal.trim(),
      order_items: items.map((item) => {
        const packageDetails = item.size !== undefined && item.sizeUnit
          ? `${item.size} ${item.sizeUnit}${item.packageLabel ? ` / ${item.packageLabel}` : ''}`
          : item.packageLabel || 'package';
        const unitPrice = item.unitPricePaise !== undefined ? formatPrice(item.unitPricePaise) : 'Price unavailable';
        const lineTotal = item.lineTotalPaise !== undefined ? formatPrice(item.lineTotalPaise) : 'Price unavailable';
        return `${item.name} (${packageDetails}) × ${item.quantity} @ ${unitPrice} each = ${lineTotal}`;
      }).join('\n'),
      order_total: formatPrice(totalPaise),
    }, { publicKey });
  }
}