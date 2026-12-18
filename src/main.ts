import 'zone.js';
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet } from '@angular/router';
import { ShopComponent } from './app/shop.component';
import { AdminComponent } from './app/admin.component';

@Component({ selector: 'app-root', standalone: true, imports: [RouterOutlet], template: '<router-outlet />' })
class AppComponent {}

bootstrapApplication(AppComponent, {
  providers: [provideRouter([
    { path: '', component: ShopComponent },
    { path: 'admin', component: AdminComponent },
    { path: '**', redirectTo: '' },
  ])],
}).catch((error: unknown) => console.error(error));