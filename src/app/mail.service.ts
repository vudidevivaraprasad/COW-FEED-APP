import { Injectable } from '@angular/core';
import emailjs from '@emailjs/browser';
import { config } from './config';
import { Customer, OrderItem } from './models';

@Injectable({ providedIn: 'root' })
export class MailService {
  async sendOrder(orderId: string, customer: Customer, items: OrderItem[]): Promise<void> {
    const { serviceId, templateId, publicKey } = config.emailjs;
    if (!serviceId || !templateId || !publicKey || [serviceId, templateId, publicKey].some((value) => value.startsWith('YOUR_'))) {
      throw new Error('EmailJS is not configured.');
    }
    await emailjs.send(serviceId, templateId, {
      subject: 'New feed order',
      order_id: orderId,
      customer_name: customer.name.trim(),
      mobile: customer.mobile.trim(),
      village: customer.village.trim(),
      mandal: customer.mandal.trim(),
      order_items: items.map((item) => `${item.name}: ${item.quantity}`).join('\n'),
    }, { publicKey });
  }
}