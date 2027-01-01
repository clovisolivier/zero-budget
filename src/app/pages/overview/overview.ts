import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from '../../models/category';
import { CategoryService } from '../../services/category.service';
import { MonthlyAllocationService } from '../../services/monthly-allocation.service';
import { TransactionService } from '../../services/transaction.service';

interface CategorySummary {
  category: Category;
  allocation: number;
  inflow: number;
  outflow: number;
  balance: number;
}

@Component({
  imports: [FormsModule],
  selector: 'app-overview',
  styleUrl: './overview.css',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly categoryService = inject(CategoryService);
  private readonly monthlyAllocationService = inject(MonthlyAllocationService);
  private readonly transactionService = inject(TransactionService);

  protected readonly summaries = signal<CategorySummary[]>([]);
  protected activeMonth = new Date().toISOString().slice(0, 7);

  constructor() {
    this.refreshSummaries();
  }

  protected changeMonth(): void {
    this.refreshSummaries();
  }

  private refreshSummaries(): void {
    const categories = this.categoryService.list();
    const transactions = this.transactionService.list();
    const monthPrefix = `${this.activeMonth}-`;

    this.summaries.set(
      categories.map((category) => {
        const categoryTransactions = transactions.filter(
          (transaction) =>
            transaction.categoryId === category.id &&
            transaction.date.startsWith(monthPrefix),
        );
        const inflow = this.totalFor(categoryTransactions, 'INFLOW');
        const outflow = this.totalFor(categoryTransactions, 'OUTFLOW');
        const allocation = this.monthlyAllocationService.get(
          category.id,
          this.activeMonth,
        );

        return {
          category,
          allocation,
          inflow,
          outflow,
          balance: allocation + inflow - outflow,
        };
      }),
    );
  }

  private totalFor(
    transactions: ReturnType<TransactionService['list']>,
    type: 'INFLOW' | 'OUTFLOW',
  ): number {
    return transactions
      .filter((transaction) => transaction.type === type)
      .reduce((total, transaction) => total + transaction.amount, 0);
  }
}
