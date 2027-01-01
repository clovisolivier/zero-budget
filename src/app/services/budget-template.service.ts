import { Injectable, inject } from '@angular/core';

import { BudgetTemplate } from '../models/budget-template';
import { MonthlyAllocation } from '../models/monthly-allocation';
import { MonthlyAllocationService } from './monthly-allocation.service';

const STORAGE_KEY = 'zero-factory.budget-template';

export function applyBudgetTemplate(
  template: BudgetTemplate[],
  allocations: MonthlyAllocation[],
  month: string,
): MonthlyAllocation[] {
  const existingCategoryIds = new Set(
    allocations
      .filter((allocation) => allocation.month === month)
      .map((allocation) => allocation.categoryId),
  );

  return template
    .filter(
      (target) =>
        !existingCategoryIds.has(target.categoryId) &&
        target.targetAmount >= 0,
    )
    .map((target) => ({
      categoryId: target.categoryId,
      month,
      allocatedAmount: target.targetAmount,
    }));
}

@Injectable({ providedIn: 'root' })
export class BudgetTemplateService {
  private readonly monthlyAllocationService = inject(MonthlyAllocationService);
  private targets: BudgetTemplate[] = [];

  constructor() {
    this.targets = this.load();
  }

  get(categoryId: string): number {
    return (
      this.targets.find((target) => target.categoryId === categoryId)
        ?.targetAmount ?? 0
    );
  }

  set(categoryId: string, targetAmount: number): BudgetTemplate {
    const target = { categoryId, targetAmount };
    this.targets = [
      ...this.targets.filter((item) => item.categoryId !== categoryId),
      target,
    ];
    this.save();
    return { ...target };
  }

  list(): BudgetTemplate[] {
    return this.targets.map((target) => ({ ...target }));
  }

  apply(month: string): number {
    const additions = applyBudgetTemplate(
      this.targets,
      this.monthlyAllocationService.list(),
      month,
    );
    for (const addition of additions) {
      this.monthlyAllocationService.set(
        addition.categoryId,
        addition.month,
        addition.allocatedAmount,
      );
    }
    return additions.length;
  }

  private load(): BudgetTemplate[] {
    try {
      const serialized = this.storage()?.getItem(STORAGE_KEY);
      if (!serialized) {
        return [];
      }

      const parsed: unknown = JSON.parse(serialized);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is BudgetTemplate =>
            this.isTarget(item),
          )
        : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(this.targets));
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

  private isTarget(value: unknown): value is BudgetTemplate {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const target = value as Record<string, unknown>;
    return (
      typeof target['categoryId'] === 'string' &&
      typeof target['targetAmount'] === 'number'
    );
  }
}
