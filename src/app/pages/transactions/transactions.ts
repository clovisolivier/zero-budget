import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from '../../models/category';
import { Transaction } from '../../models/transaction';
import { CategoryService } from '../../services/category.service';
import { TransactionService } from '../../services/transaction.service';

@Component({
  imports: [FormsModule],
  selector: 'app-transactions',
  styleUrl: './transactions.css',
  templateUrl: './transactions.html',
})
export class Transactions {
  private readonly categoryService = inject(CategoryService);
  private readonly transactionService = inject(TransactionService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected readonly transactions = signal<Transaction[]>(
    this.transactionService.list(),
  );
  protected transactionCategoryId = '';
  protected transactionDate = new Date().toISOString().slice(0, 10);
  protected transactionType: Transaction['type'] = 'OUTFLOW';
  protected transactionAmount: number | null = null;
  protected transactionMemo = '';
  protected editingTransactionId: string | null = null;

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

  protected startEditing(transaction: Transaction): void {
    this.editingTransactionId = transaction.id;
    this.transactionCategoryId = transaction.categoryId;
    this.transactionDate = transaction.date;
    this.transactionType = transaction.type;
    this.transactionAmount = transaction.amount;
    this.transactionMemo = transaction.memo ?? '';
  }

  protected cancelEditing(): void {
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
    this.cancelEditing();
  }

  protected deleteTransaction(id: string): void {
    this.transactionService.delete(id);
    this.refreshTransactions();
  }

  protected categoryNameFor(categoryId: string): string {
    return (
      this.categories().find((category) => category.id === categoryId)?.name ??
      'Catégorie introuvable'
    );
  }

  private refreshTransactions(): void {
    this.transactions.set(this.transactionService.list());
  }

  private resetTransactionForm(): void {
    this.transactionCategoryId = '';
    this.transactionDate = new Date().toISOString().slice(0, 10);
    this.transactionType = 'OUTFLOW';
    this.transactionAmount = null;
    this.transactionMemo = '';
  }
}
