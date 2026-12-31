import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from './models/category';
import { Transaction } from './models/transaction';
import {
  CategoryInUseError,
  CategoryNameConflictError,
  CategoryService,
} from './services/category.service';
import { MonthlyAllocationService } from './services/monthly-allocation.service';
import { TransactionService } from './services/transaction.service';

@Component({
  imports: [FormsModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly categoryService = inject(CategoryService);
  private readonly transactionService = inject(TransactionService);
  private readonly monthlyAllocationService = inject(MonthlyAllocationService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected readonly transactions = signal<Transaction[]>(
    this.transactionService.list(),
  );
  protected name = '';
  protected allocatedAmount: number | null = null;
  protected editingId: string | null = null;
  protected editName = '';
  protected editAllocatedAmount: number | null = null;
  protected categoryError = '';
  protected activeMonth = new Date().toISOString().slice(0, 7);
  protected allocationValues: Record<string, number | null> = {};
  protected transactionCategoryId = '';
  protected transactionDate = new Date().toISOString().slice(0, 10);
  protected transactionType: Transaction['type'] = 'OUTFLOW';
  protected transactionAmount: number | null = null;
  protected transactionMemo = '';
  protected editingTransactionId: string | null = null;

  constructor() {
    this.refreshAllocationValues();
  }

  protected createCategory(): void {
    const name = this.name.trim();
    if (!name || this.allocatedAmount === null) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.create({
        name,
        allocatedAmount: this.allocatedAmount,
      });
    } catch (error) {
      this.categoryError = this.categoryErrorMessage(error);
      return;
    }

    this.refreshCategories();
    this.name = '';
    this.allocatedAmount = null;
  }

  protected startEditing(category: Category): void {
    this.categoryError = '';
    this.editingId = category.id;
    this.editName = category.name;
    this.editAllocatedAmount = category.allocatedAmount;
  }

  protected cancelEditing(): void {
    this.categoryError = '';
    this.editingId = null;
    this.editName = '';
    this.editAllocatedAmount = null;
  }

  protected updateCategory(id: string): void {
    const name = this.editName.trim();
    if (!name || this.editAllocatedAmount === null) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.update(id, {
        name,
        allocatedAmount: this.editAllocatedAmount,
      });
    } catch (error) {
      this.categoryError = this.categoryErrorMessage(error);
      return;
    }

    this.refreshCategories();
    this.cancelEditing();
  }

  protected deleteCategory(id: string): void {
    this.categoryError = '';
    try {
      this.categoryService.delete(id);
    } catch (error) {
      this.categoryError =
        error instanceof CategoryInUseError
          ? error.message
          : 'Unable to delete the category.';
      return;
    }

    this.refreshCategories();
  }

  protected changeMonth(): void {
    this.refreshAllocationValues();
  }

  protected allocationFor(categoryId: string): number {
    return this.monthlyAllocationService.get(categoryId, this.activeMonth);
  }

  protected saveAllocation(categoryId: string): void {
    const amount = this.allocationValues[categoryId];
    if (amount === null || amount === undefined) {
      return;
    }

    this.monthlyAllocationService.set(
      categoryId,
      this.activeMonth,
      amount,
    );
  }

  protected createTransaction(): void {
    if (
      !this.transactionCategoryId ||
      !this.transactionDate ||
      this.transactionAmount === null
    ) {
      return;
    }

    this.transactionService.create({
      categoryId: this.transactionCategoryId,
      date: this.transactionDate,
      amount: this.transactionAmount,
      type: this.transactionType,
      memo: this.transactionMemo.trim() || undefined,
    });
    this.refreshTransactions();
    this.resetTransactionForm();
  }

  protected startEditingTransaction(transaction: Transaction): void {
    this.editingTransactionId = transaction.id;
    this.transactionCategoryId = transaction.categoryId;
    this.transactionDate = transaction.date;
    this.transactionType = transaction.type;
    this.transactionAmount = transaction.amount;
    this.transactionMemo = transaction.memo ?? '';
  }

  protected cancelEditingTransaction(): void {
    this.editingTransactionId = null;
    this.resetTransactionForm();
  }

  protected updateTransaction(id: string): void {
    if (
      !this.transactionCategoryId ||
      !this.transactionDate ||
      this.transactionAmount === null
    ) {
      return;
    }

    this.transactionService.update(id, {
      categoryId: this.transactionCategoryId,
      date: this.transactionDate,
      amount: this.transactionAmount,
      type: this.transactionType,
      memo: this.transactionMemo.trim() || undefined,
    });
    this.refreshTransactions();
    this.cancelEditingTransaction();
  }

  protected deleteTransaction(id: string): void {
    this.transactionService.delete(id);
    this.refreshTransactions();
  }

  protected balanceFor(categoryId: string): number {
    const category = this.categories().find((item) => item.id === categoryId);
    if (!category) {
      return 0;
    }

    const transactionTotal = this.transactions()
      .filter(
        (transaction) =>
          transaction.categoryId === categoryId &&
          transaction.date.slice(0, 7) === this.activeMonth,
      )
      .reduce(
        (total, transaction) =>
          total +
          (transaction.type === 'INFLOW'
            ? transaction.amount
            : -transaction.amount),
        0,
      );

    return this.allocationFor(categoryId) + transactionTotal;
  }

  protected categoryNameFor(categoryId: string): string {
    return (
      this.categories().find((category) => category.id === categoryId)?.name ??
      'Catégorie introuvable'
    );
  }

  private refreshCategories(): void {
    this.categories.set(this.categoryService.list());
    this.refreshAllocationValues();
  }

  private refreshAllocationValues(): void {
    this.allocationValues = Object.fromEntries(
      this.categories().map((category) => [
        category.id,
        this.allocationFor(category.id),
      ]),
    );
  }

  private refreshTransactions(): void {
    this.transactions.set(this.transactionService.list());
  }

  private categoryErrorMessage(error: unknown): string {
    if (error instanceof CategoryInUseError) {
      return error.message;
    }

    if (error instanceof CategoryNameConflictError) {
      return error.message;
    }

    return 'Unable to save the category.';
  }

  private resetTransactionForm(): void {
    this.transactionCategoryId = '';
    this.transactionDate = new Date().toISOString().slice(0, 10);
    this.transactionType = 'OUTFLOW';
    this.transactionAmount = null;
    this.transactionMemo = '';
  }
}
