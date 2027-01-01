import { Routes } from '@angular/router';

import { Configuration } from './pages/configuration/configuration';
import { Overview } from './pages/overview/overview';
import { Transactions } from './pages/transactions/transactions';

export const routes: Routes = [
  { path: '', redirectTo: 'configuration', pathMatch: 'full' },
  { path: 'configuration', component: Configuration },
  { path: 'overview', component: Overview },
  { path: 'transactions', component: Transactions },
  { path: '**', redirectTo: 'configuration' },
];
