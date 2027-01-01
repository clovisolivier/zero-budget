import { Injectable } from '@angular/core';

import { Category } from '../models/category';
import { TransactionService } from './transaction.service';

export type CategoryInput = Omit<Category, 'id'>;
export type CategoryPatch = Partial<CategoryInput>;

interface StoredCategory {
  id: string;
  name: string;
  targetMonthlyAmount?: number;
  allocatedAmount?: number;
}

const STORAGE_KEY = 'zero-factory.categories';

export class CategoryInUseError extends Error {
  constructor() {
    super('This category cannot be deleted because it has transactions.');
    this.name = 'CategoryInUseError';
  }
}

export class InvalidMonthlyTargetError extends Error {
  constructor() {
    super('Monthly target must be a finite number greater than or equal to zero.');
    this.name = 'InvalidMonthlyTargetError';
  }
}

export class CategoryNameConflictError extends Error {
  constructor(name: string) {
    super(`A category named "${name}" already exists.`);
    this.name = 'CategoryNameConflictError';
  }
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private categories: Category[] = [];

  constructor(private readonly transactionService: TransactionService) {
    this.categories = this.load();
  }

  list(): Category[] {
    return this.categories.map((category) => ({ ...category }));
  }

  getById(id: string): Category | undefined {
    const category = this.categories.find((item) => item.id === id);
    return category ? { ...category } : undefined;
  }

  create(input: CategoryInput): Category {
    const name = input.name.trim();
    this.validateTarget(input.targetMonthlyAmount);
    if (this.hasNameConflict(name)) {
      throw new CategoryNameConflictError(name);
    }

    const category: Category = {
      ...input,
      name,
      id: this.createId(),
    };

    this.categories = [...this.categories, category];
    this.save();
    return { ...category };
  }

  update(id: string, patch: CategoryPatch): Category | undefined {
    const index = this.categories.findIndex((category) => category.id === id);
    if (index === -1) {
      return undefined;
    }

    const name = patch.name?.trim() ?? this.categories[index].name;
    const targetMonthlyAmount =
      patch.targetMonthlyAmount ?? this.categories[index].targetMonthlyAmount;
    this.validateTarget(targetMonthlyAmount);
    if (this.hasNameConflict(name, id)) {
      throw new CategoryNameConflictError(name);
    }

    const updated = { ...this.categories[index], ...patch, name, id };
    this.categories = this.categories.map((category, categoryIndex) =>
      categoryIndex === index ? updated : category,
    );
    this.save();
    return { ...updated };
  }

  delete(id: string): boolean {
    if (this.transactionService.list().some((transaction) => transaction.categoryId === id)) {
      throw new CategoryInUseError();
    }

    const originalLength = this.categories.length;
    this.categories = this.categories.filter((category) => category.id !== id);

    if (this.categories.length === originalLength) {
      return false;
    }

    this.save();
    return true;
  }

  private load(): Category[] {
    try {
      const serialized = this.storage()?.getItem(STORAGE_KEY);
      if (!serialized) {
        return [];
      }

      const parsed: unknown = JSON.parse(serialized);
      return Array.isArray(parsed)
        ? parsed
            .filter((item): item is StoredCategory => this.isStoredCategory(item))
            .map((category) => ({
              id: category.id,
              name: category.name,
              targetMonthlyAmount:
                category.targetMonthlyAmount ?? category.allocatedAmount ?? 0,
            }))
        : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(this.categories));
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

  private isStoredCategory(value: unknown): value is StoredCategory {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const category = value as Record<string, unknown>;
    return (
      typeof category['id'] === 'string' &&
      typeof category['name'] === 'string' &&
      (typeof category['targetMonthlyAmount'] === 'number' ||
        typeof category['allocatedAmount'] === 'number')
    );
  }

  private hasNameConflict(name: string, excludedId?: string): boolean {
    const normalizedName = name.trim().toLocaleLowerCase();
    return this.categories.some(
      (category) =>
        category.id !== excludedId &&
        category.name.trim().toLocaleLowerCase() === normalizedName,
    );
  }

  private validateTarget(targetMonthlyAmount: number): void {
    if (
      !Number.isFinite(targetMonthlyAmount) ||
      targetMonthlyAmount < 0
    ) {
      throw new InvalidMonthlyTargetError();
    }
  }

}
