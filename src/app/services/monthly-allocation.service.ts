import { Injectable } from '@angular/core';

import { MonthlyAllocation } from '../models/monthly-allocation';

const STORAGE_KEY = 'zero-factory.monthly-allocations';

export interface ReallocationResult {
  sourceAmount: number | null;
  destinationAmount: number | null;
}

export function calculateMonthlyReallocation(
  sourceAmount: number | null,
  destinationAmount: number | null,
  amount: number,
): ReallocationResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Transfer amount must be greater than zero.');
  }

  if (sourceAmount === null && destinationAmount === null) {
    throw new Error('Select a source or destination category.');
  }

  if (sourceAmount !== null && sourceAmount < amount) {
    throw new Error('Transfer amount exceeds the available allocation.');
  }

  return {
    sourceAmount:
      sourceAmount === null ? null : sourceAmount - amount,
    destinationAmount:
      destinationAmount === null ? null : destinationAmount + amount,
  };
}

@Injectable({ providedIn: 'root' })
export class MonthlyAllocationService {
  private allocations: MonthlyAllocation[] = [];

  constructor() {
    this.allocations = this.load();
  }

  get(categoryId: string, month: string): number {
    return (
      this.allocations.find(
        (allocation) =>
          allocation.categoryId === categoryId && allocation.month === month,
      )?.allocatedAmount ?? 0
    );
  }

  set(
    categoryId: string,
    month: string,
    allocatedAmount: number,
  ): MonthlyAllocation {
    const existingIndex = this.allocations.findIndex(
      (allocation) =>
        allocation.categoryId === categoryId && allocation.month === month,
    );
    const allocation = { categoryId, month, allocatedAmount };

    if (existingIndex === -1) {
      this.allocations = [...this.allocations, allocation];
    } else {
      this.allocations = this.allocations.map((item, index) =>
        index === existingIndex ? allocation : item,
      );
    }

    this.save();
    return { ...allocation };
  }

  transfer(
    sourceCategoryId: string | null,
    destinationCategoryId: string | null,
    month: string,
    amount: number,
  ): void {
    if (sourceCategoryId === destinationCategoryId) {
      throw new Error('Source and destination categories must be different.');
    }

    const sourceAmount = sourceCategoryId
      ? this.get(sourceCategoryId, month)
      : null;
    const destinationAmount = destinationCategoryId
      ? this.get(destinationCategoryId, month)
      : null;
    const result = calculateMonthlyReallocation(
      sourceAmount,
      destinationAmount,
      amount,
    );

    if (sourceCategoryId && result.sourceAmount !== null) {
      this.set(sourceCategoryId, month, result.sourceAmount);
    }
    if (destinationCategoryId && result.destinationAmount !== null) {
      this.set(destinationCategoryId, month, result.destinationAmount);
    }
  }

  list(): MonthlyAllocation[] {
    return this.allocations.map((allocation) => ({ ...allocation }));
  }

  private load(): MonthlyAllocation[] {
    try {
      const serialized = this.storage()?.getItem(STORAGE_KEY);
      if (!serialized) {
        return [];
      }

      const parsed: unknown = JSON.parse(serialized);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is MonthlyAllocation =>
            this.isAllocation(item),
          )
        : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(this.allocations));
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

  private isAllocation(value: unknown): value is MonthlyAllocation {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const allocation = value as Record<string, unknown>;
    return (
      typeof allocation['categoryId'] === 'string' &&
      typeof allocation['month'] === 'string' &&
      typeof allocation['allocatedAmount'] === 'number'
    );
  }
}
