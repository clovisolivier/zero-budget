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
  targetAmount?: number;
  targetFrequency?: 'monthly' | 'bimonthly' | 'annual';
}

const STORAGE_KEY = 'zero-budget.categories';
const LEGACY_STORAGE_KEY = 'zero-factory.categories';

const DEFAULT_CATEGORIES: ReadonlyArray<CategoryInput> = [
  { name: 'Logement', targetMonthlyAmount: 1500 },
  { name: 'Factures courantes', targetMonthlyAmount: 180 },
  { name: 'Alimentation', targetMonthlyAmount: 400 },
  { name: 'Transport', targetMonthlyAmount: 120 },
  { name: 'Sante', targetMonthlyAmount: 100 },
  { name: 'Assurances', targetMonthlyAmount: 100 },
  { name: 'Remboursement des dettes', targetMonthlyAmount: 0 },
  { name: 'Vie personnelle & famille', targetMonthlyAmount: 300 },
  { name: 'Dons', targetMonthlyAmount: 50 },
  { name: 'Loisirs', targetMonthlyAmount: 250 },
  { name: "Fond d'urgence", targetMonthlyAmount: 300 },
  { name: 'Epargne & projets', targetMonthlyAmount: 300 },
  { name: 'Autres', targetMonthlyAmount: 100 },
];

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

export class CategoriesInUseError extends Error {
  constructor() {
    super('Categories cannot be reset while transactions exist.');
    this.name = 'CategoriesInUseError';
  }
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private categories: Category[] = [];

  constructor(private readonly transactionService: TransactionService) {
    const storedCategories = this.load();
    this.categories =
      storedCategories ??
      DEFAULT_CATEGORIES.map((category) => ({
        ...category,
        id: this.createId(),
      }));

    if (storedCategories === null) {
      this.save();
    }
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
    const targetAmount = input.targetAmount ?? input.targetMonthlyAmount;
    const targetFrequency = input.targetFrequency ?? 'monthly';
    this.validateTarget(targetAmount);
    if (this.hasNameConflict(name)) {
      throw new CategoryNameConflictError(name);
    }

    const category: Category = {
      ...input,
      name,
      targetAmount,
      targetFrequency,
      targetMonthlyAmount: this.toMonthlyAmount(targetAmount, targetFrequency),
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
    const targetAmount =
      patch.targetAmount ??
      patch.targetMonthlyAmount ??
      this.categories[index].targetAmount ??
      this.categories[index].targetMonthlyAmount;
    const targetFrequency =
      patch.targetFrequency ?? this.categories[index].targetFrequency ?? 'monthly';
    this.validateTarget(targetAmount);
    if (this.hasNameConflict(name, id)) {
      throw new CategoryNameConflictError(name);
    }

    const updated = {
      ...this.categories[index],
      ...patch,
      name,
      targetAmount,
      targetFrequency,
      targetMonthlyAmount: this.toMonthlyAmount(targetAmount, targetFrequency),
      id,
    };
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

  reset(): Category[] {
    if (this.transactionService.list().length > 0) {
      throw new CategoriesInUseError();
    }

    this.categories = DEFAULT_CATEGORIES.map((category) => ({
      ...category,
      id: this.createId(),
    }));
    this.save();
    return this.list();
  }

  private load(): Category[] | null {
    try {
      const storage = this.storage();
      let serialized = storage?.getItem(STORAGE_KEY);
      if (serialized === null && storage) {
        const legacySerialized = storage.getItem(LEGACY_STORAGE_KEY);
        if (legacySerialized) {
          serialized = legacySerialized;
          storage.setItem(STORAGE_KEY, legacySerialized);
          storage.removeItem(LEGACY_STORAGE_KEY);
        }
      }

      if (serialized === null || serialized === undefined) {
        return null;
      }

      const parsed: unknown = JSON.parse(serialized);
      return Array.isArray(parsed)
        ? parsed
            .filter((item): item is StoredCategory => this.isStoredCategory(item))
            .map((category) => ({
              id: category.id,
              name: category.name,
              targetAmount:
                category.targetAmount ??
                category.targetMonthlyAmount ??
                category.allocatedAmount ??
                0,
              targetFrequency: category.targetFrequency ?? 'monthly',
              targetMonthlyAmount: this.toMonthlyAmount(
                category.targetAmount ??
                  category.targetMonthlyAmount ??
                  category.allocatedAmount ??
                  0,
                category.targetFrequency ?? 'monthly',
              ),
            }))
        : null;
    } catch {
      return null;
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

  private toMonthlyAmount(
    amount: number,
    frequency: 'monthly' | 'bimonthly' | 'annual',
  ): number {
    const divisors = {
      monthly: 1,
      bimonthly: 2,
      annual: 12,
    };
    return amount / divisors[frequency];
  }

}
