import { Injectable } from '@angular/core';

import { Transaction } from '../models/transaction';

export type TransactionInput = Omit<Transaction, 'id'>;
export type TransactionPatch = Partial<TransactionInput>;

const STORAGE_KEY = 'zero-factory.transactions';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private transactions: Transaction[] = [];

  constructor() {
    this.transactions = this.load();
  }

  list(): Transaction[] {
    return this.transactions.map((transaction) => ({ ...transaction }));
  }

  getById(id: string): Transaction | undefined {
    const transaction = this.transactions.find((item) => item.id === id);
    return transaction ? { ...transaction } : undefined;
  }

  create(input: TransactionInput): Transaction {
    const transaction = { ...input, id: this.createId() };
    this.transactions = [...this.transactions, transaction];
    this.save();
    return { ...transaction };
  }

  update(id: string, patch: TransactionPatch): Transaction | undefined {
    const index = this.transactions.findIndex(
      (transaction) => transaction.id === id,
    );
    if (index === -1) {
      return undefined;
    }

    const updated = { ...this.transactions[index], ...patch, id };
    this.transactions = this.transactions.map((transaction, transactionIndex) =>
      transactionIndex === index ? updated : transaction,
    );
    this.save();
    return { ...updated };
  }

  delete(id: string): boolean {
    const originalLength = this.transactions.length;
    this.transactions = this.transactions.filter(
      (transaction) => transaction.id !== id,
    );

    if (this.transactions.length === originalLength) {
      return false;
    }

    this.save();
    return true;
  }

  private load(): Transaction[] {
    try {
      const serialized = this.storage()?.getItem(STORAGE_KEY);
      if (!serialized) {
        return [];
      }

      const parsed: unknown = JSON.parse(serialized);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is Transaction =>
            this.isTransaction(item),
          )
        : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(this.transactions));
    } catch {
      // The in-memory cache remains authoritative when browser storage is unavailable.
    }
  }

  private storage(): Storage | undefined {
    try {
      return typeof localStorage === 'undefined' ? undefined : localStorage;
    } catch {
      return undefined;
    }
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  private isTransaction(value: unknown): value is Transaction {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const transaction = value as Record<string, unknown>;
    return (
      typeof transaction['id'] === 'string' &&
      typeof transaction['categoryId'] === 'string' &&
      typeof transaction['date'] === 'string' &&
      typeof transaction['amount'] === 'number' &&
      (transaction['type'] === 'INFLOW' ||
        transaction['type'] === 'OUTFLOW') &&
      (transaction['memo'] === undefined ||
        typeof transaction['memo'] === 'string')
    );
  }
}
