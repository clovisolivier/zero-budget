import { Routes } from '@angular/router';

import { Configuration } from './pages/configuration/configuration';
import { Transactions } from './pages/transactions/transactions';

export const routes: Routes = [
  { path: '', redirectTo: 'configuration', pathMatch: 'full' },
  { path: 'configuration', component: Configuration },
  { path: 'transactions', component: Transactions },
  { path: '**', redirectTo: 'configuration' },
];
