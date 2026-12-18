import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArrowRight, Check, CircleCheck, ClipboardList, LogOut, RefreshCw, Sprout } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Order } from './models';

@Component({ selector: 'app-admin', standalone: true, imports: [FormsModule, DatePipe, LucideAngularModule], templateUrl: './admin.component.html' })
export class AdminComponent implements OnInit {
  readonly icons = { ArrowRight, Check, CircleCheck, ClipboardList, LogOut, RefreshCw, Sprout };
  email = '';
  password = '';
  newPassword = '';
  needsPassword = false;
  authenticated = false;
  checking = true;
  loading = false;
  busyId = '';
  status: 'pending' | 'delivered' = 'pending';
  orders: Order[] = [];
  nextCursor: string | null = null;
  error = '';

  constructor(private auth: AuthService, private api: ApiService, private changeDetector: ChangeDetectorRef) {}
  async ngOnInit(): Promise<void> { this.authenticated = !!(await this.auth.token()); this.checking = false; this.changeDetector.markForCheck(); if (this.authenticated) await this.load(); }

  async signIn(): Promise<void> {
    this.loading = true; this.error = '';
    try {
      if (this.needsPassword) { await this.auth.setPassword(this.newPassword); this.needsPassword = false; }
      else if (await this.auth.signIn(this.email, this.password) === 'new-password') { this.needsPassword = true; this.loading = false; return; }
      this.password = ''; this.newPassword = ''; this.authenticated = true; await this.load();
    } catch (error) { this.error = error instanceof Error ? error.message : 'Sign in failed.'; }
    finally { this.loading = false; this.changeDetector.markForCheck(); }
  }

  signOut(): void { this.auth.signOut(); this.authenticated = false; this.orders = []; this.error = ''; this.status = 'pending'; }
  async selectStatus(status: 'pending' | 'delivered'): Promise<void> { if (this.loading) return; this.status = status; this.orders = []; this.nextCursor = null; await this.load(); }
  async load(more = false): Promise<void> {
    this.loading = true; this.error = '';
    try {
      const token = await this.auth.token();
      if (!token) { this.signOut(); throw new Error('Your session has expired. Please sign in again.'); }
      const page = await this.api.listOrders(this.status, token, more ? this.nextCursor || undefined : undefined);
      this.orders = more ? [...this.orders, ...page.orders] : page.orders;
      this.nextCursor = page.nextCursor;
    } catch (error) { this.error = error instanceof Error ? error.message : 'Could not load orders.'; }
    finally { this.loading = false; this.changeDetector.markForCheck(); }
  }
  async deliver(order: Order): Promise<void> {
    this.busyId = order.id; this.error = '';
    try {
      const token = await this.auth.token();
      if (!token) { this.signOut(); throw new Error('Your session has expired. Please sign in again.'); }
      await this.api.markDelivered(order.id, token);
      this.orders = this.orders.filter((item) => item.id !== order.id);
    } catch (error) { this.error = error instanceof Error ? error.message : 'Could not update order.'; }
    finally { this.busyId = ''; this.changeDetector.markForCheck(); }
  }
}