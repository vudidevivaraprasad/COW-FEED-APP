import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ArrowRight, Check, CircleCheck, ClipboardList, LogOut, Package, Pencil, Plus, RefreshCw, Sprout, X } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Order, Product, ProductImageInput, ProductInput, ProductStatus } from './models';

@Component({ selector: 'app-admin', standalone: true, imports: [FormsModule, CurrencyPipe, DatePipe, LucideAngularModule], templateUrl: './admin.component.html', styleUrl: './admin.component.css' })
export class AdminComponent implements OnInit {
  readonly icons = { ArrowRight, Check, CircleCheck, ClipboardList, LogOut, Package, Pencil, Plus, RefreshCw, Sprout, X };
  email = '';
  password = '';
  newPassword = '';
  needsPassword = false;
  authenticated = false;
  checking = true;
  loading = false;
  busyId = '';
  section: 'orders' | 'products' = 'orders';
  status: 'pending' | 'delivered' = 'pending';
  orders: Order[] = [];
  nextCursor: string | null = null;
  products: Product[] = [];
  productLoading = false;
  productSaving = false;
  productError = '';
  productSuccess = '';
  editingProductId = '';
  productDraft: ProductInput = this.emptyProductDraft();
  error = '';

  constructor(private auth: AuthService, private api: ApiService, private changeDetector: ChangeDetectorRef) {}
  async ngOnInit(): Promise<void> { this.authenticated = !!(await this.auth.token()); this.checking = false; this.changeDetector.markForCheck(); if (this.authenticated) await Promise.all([this.load(), this.loadProducts()]); }

  async signIn(): Promise<void> {
    this.loading = true; this.error = '';
    try {
      if (this.needsPassword) { await this.auth.setPassword(this.newPassword); this.needsPassword = false; }
      else if (await this.auth.signIn(this.email, this.password) === 'new-password') { this.needsPassword = true; this.loading = false; return; }
      this.password = ''; this.newPassword = ''; this.authenticated = true; await Promise.all([this.load(), this.loadProducts()]);
    } catch (error) { this.error = error instanceof Error ? error.message : 'Sign in failed.'; }
    finally { this.loading = false; this.changeDetector.markForCheck(); }
  }

  signOut(): void { this.auth.signOut(); this.authenticated = false; this.orders = []; this.products = []; this.error = ''; this.productError = ''; this.status = 'pending'; this.section = 'orders'; }
  async selectSection(section: 'orders' | 'products'): Promise<void> {
    this.section = section;
    if (section === 'products') await this.loadProducts();
  }
  async refresh(): Promise<void> { if (this.section === 'products') await this.loadProducts(); else await this.load(); }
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

  async loadProducts(): Promise<void> {
    this.productLoading = true; this.productError = '';
    try {
      const token = await this.auth.token();
      if (!token) { this.signOut(); throw new Error('Your session has expired. Please sign in again.'); }
      const result = await this.api.listAdminProducts(token);
      this.products = result.products.map((product) => ({ ...product, stock: product.stock ?? 0, images: product.images ?? [] }));
    } catch (error) { this.productError = error instanceof Error ? error.message : 'Could not load products.'; }
    finally { this.productLoading = false; this.changeDetector.markForCheck(); }
  }

  async saveProduct(form: NgForm): Promise<void> {
    if (form.invalid || this.productSaving) return;
    this.productSaving = true; this.productError = ''; this.productSuccess = '';
    try {
      const token = await this.auth.token();
      if (!token) { this.signOut(); throw new Error('Your session has expired. Please sign in again.'); }
      const result = this.editingProductId
        ? await this.api.updateProduct(this.editingProductId, this.productDraft, token)
        : await this.api.createProduct(this.productDraft, token);
      this.products = [...this.products.filter((product) => product.id !== result.product.id), result.product]
        .sort((left, right) => left.name.localeCompare(right.name));
      this.productSuccess = this.editingProductId ? 'Product updated.' : 'Product added.';
      this.cancelProductEdit();
    } catch (error) { this.productError = error instanceof Error ? error.message : 'Could not save product.'; }
    finally { this.productSaving = false; this.changeDetector.markForCheck(); }
  }

  editProduct(product: Product): void {
    this.editingProductId = product.id;
    this.productDraft = this.productInput(product);
    this.productError = '';
    this.productSuccess = '';
  }

  async toggleProductStatus(product: Product): Promise<void> {
    this.productSaving = true; this.productError = ''; this.productSuccess = '';
    try {
      const token = await this.auth.token();
      if (!token) { this.signOut(); throw new Error('Your session has expired. Please sign in again.'); }
      const status: ProductStatus = product.status === 'active' ? 'inactive' : 'active';
      const result = await this.api.updateProduct(product.id, this.productInput(product, status), token);
      this.products = this.products.map((item) => item.id === product.id ? result.product : item);
      this.productSuccess = status === 'active' ? 'Product restored to the storefront.' : 'Product removed from the storefront.';
    } catch (error) { this.productError = error instanceof Error ? error.message : 'Could not update product.'; }
    finally { this.productSaving = false; this.changeDetector.markForCheck(); }
  }

  cancelProductEdit(): void {
    this.editingProductId = '';
    this.productDraft = this.emptyProductDraft();
  }

  private emptyProductDraft(): ProductInput {
    return { name: '', description: '', packageLabel: '', size: 1, sizeUnit: '', price: 0, stock: 0, images: [], status: 'active' };
  }

  private productInput(product: Product, status: ProductStatus = product.status): ProductInput {
    return {
      name: product.name,
      description: product.description,
      packageLabel: product.packageLabel,
      size: product.size,
      sizeUnit: product.sizeUnit,
      price: product.pricePaise / 100,
      stock: product.stock ?? 0,
      images: (product.images || []).map((image): ProductImageInput => ({ id: image.id })),
      status,
    };
  }

  async addProductImages(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';
    this.productError = '';
    const availableSlots = 2 - this.productDraft.images.length;
    if (files.length > availableSlots) {
      this.productError = 'A product can have up to two images.';
      return;
    }
    try {
      const newImages = await Promise.all(files.map((file) => this.prepareProductImage(file)));
      this.productDraft = { ...this.productDraft, images: [...this.productDraft.images, ...newImages] };
    } catch (error) {
      this.productError = error instanceof Error ? error.message : 'Could not read the selected image.';
    }
  }

  removeProductImage(index: number): void {
    this.productDraft = { ...this.productDraft, images: this.productDraft.images.filter((_, itemIndex) => itemIndex !== index) };
  }

  productImagePreview(image: ProductImageInput): string {
    if (image.id) return this.products.find((product) => product.images?.some((existing) => existing.id === image.id))?.images.find((existing) => existing.id === image.id)?.url || '';
    return image.contentType && image.data ? `data:${image.contentType};base64,${image.data}` : '';
  }

  private async prepareProductImage(file: File): Promise<ProductImageInput> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Choose a JPEG, PNG, or WebP image.');
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not process the selected image.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not process the selected image.')), 'image/jpeg', 0.8);
      });
      if (blob.size > 2 * 1024 * 1024) throw new Error('Each product image must be no larger than 2 MB after compression.');
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the selected image.'));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(blob);
      });
      return { data: dataUrl.split(',', 2)[1], contentType: 'image/jpeg' };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}