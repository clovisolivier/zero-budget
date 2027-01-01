import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from '../../models/category';
import {
  CategoryInUseError,
  CategoryNameConflictError,
  CategoriesInUseError,
  CategoryService,
  InvalidMonthlyTargetError,
} from '../../services/category.service';
import { AllocationGuide } from './allocation-guide/allocation-guide';
import { AllocationSummary } from './allocation-summary/allocation-summary';
import { IncomePanel } from './income-panel/income-panel';

@Component({
  imports: [FormsModule, IncomePanel, AllocationSummary, AllocationGuide],
  selector: 'app-configuration',
  styleUrl: './configuration.css',
  templateUrl: './configuration.html',
})
export class Configuration {
  private readonly categoryService = inject(CategoryService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected readonly monthlyIncome = signal<number | null>(null);
  protected readonly totalMonthlyTarget = computed(() =>
    this.categories().reduce(
      (total, category) => total + category.targetMonthlyAmount,
      0,
    ),
  );
  protected readonly unallocatedAmount = computed(() => {
    const income = this.monthlyIncome();
    return income === null ? null : income - this.totalMonthlyTarget();
  });
  protected name = '';
  protected targetMonthlyAmount: number | null = null;
  protected targetFrequency: 'monthly' | 'bimonthly' | 'annual' = 'monthly';
  protected editingId: string | null = null;
  protected editName = '';
  protected editTargetMonthlyAmount: number | null = null;
  protected editTargetFrequency: 'monthly' | 'bimonthly' | 'annual' = 'monthly';
  protected categoryError = '';

  protected formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);
  }

  protected editIncome(): void {
    const incomePanel = document.querySelector('app-income-panel');
    incomePanel?.dispatchEvent(new CustomEvent('edit-income'));
  }

  protected allocateRemainingToEmergencyFund(): void {
    const remaining = this.unallocatedAmount();
    if (remaining === null || remaining <= 0) {
      return;
    }

    const emergencyFund = this.categories().find(
      (category) => category.name.toLocaleLowerCase() === "fond d'urgence",
    );
    if (!emergencyFund) {
      this.categoryService.create({
        name: "Fond d'urgence",
        targetAmount: remaining,
        targetMonthlyAmount: remaining,
        targetFrequency: 'monthly',
      });
      this.categoryError = '';
      this.refreshCategories();
      return;
    }

    const currentAmount =
      emergencyFund.targetAmount ?? emergencyFund.targetMonthlyAmount;
    const currentFrequency = emergencyFund.targetFrequency ?? 'monthly';
    const targetAmount =
      currentFrequency === 'monthly'
        ? currentAmount + remaining
        : currentFrequency === 'bimonthly'
          ? currentAmount + remaining * 2
          : currentAmount + remaining * 12;

    this.categoryService.update(emergencyFund.id, {
      targetAmount,
      targetFrequency: currentFrequency,
      targetMonthlyAmount: targetAmount / (currentFrequency === 'bimonthly' ? 2 : currentFrequency === 'annual' ? 12 : 1),
    });
    this.categoryError = '';
    this.refreshCategories();
  }

  protected createCategory(): void {
    const name = this.name.trim();
    if (!name || (this.targetMonthlyAmount ?? 0) < 0) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.create({
        name,
        targetMonthlyAmount: this.targetMonthlyAmount ?? 0,
        targetAmount: this.targetMonthlyAmount ?? 0,
        targetFrequency: this.targetFrequency,
      });
    } catch (error) {
      this.categoryError = this.categoryErrorMessage(error);
      return;
    }

    this.refreshCategories();
    this.name = '';
    this.targetMonthlyAmount = null;
    this.targetFrequency = 'monthly';
  }

  protected startEditing(category: Category): void {
    this.categoryError = '';
    this.editingId = category.id;
    this.editName = category.name;
    this.editTargetMonthlyAmount =
      category.targetAmount ?? category.targetMonthlyAmount;
    this.editTargetFrequency = category.targetFrequency ?? 'monthly';
  }

  protected cancelEditing(): void {
    this.categoryError = '';
    this.editingId = null;
    this.editName = '';
    this.editTargetMonthlyAmount = null;
    this.editTargetFrequency = 'monthly';
  }

  protected updateCategory(id: string): void {
    const name = this.editName.trim();
    if (
      !name ||
      this.editTargetMonthlyAmount === null ||
      this.editTargetMonthlyAmount < 0
    ) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.update(id, {
        name,
        targetMonthlyAmount: this.editTargetMonthlyAmount,
        targetAmount: this.editTargetMonthlyAmount,
        targetFrequency: this.editTargetFrequency,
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

  protected resetCategories(): void {
    if (!window.confirm('Reset all categories to the beginner-friendly defaults?')) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.reset();
    } catch (error) {
      this.categoryError =
        error instanceof CategoriesInUseError
          ? error.message
          : 'Unable to reset categories.';
      return;
    }

    this.cancelEditing();
    this.refreshCategories();
  }

  private refreshCategories(): void {
    this.categories.set(this.categoryService.list());
  }

  private categoryErrorMessage(error: unknown): string {
    if (error instanceof CategoryInUseError) {
      return error.message;
    }

    if (error instanceof CategoryNameConflictError) {
      return error.message;
    }

    if (error instanceof InvalidMonthlyTargetError) {
      return error.message;
    }

    return 'Unable to save the category.';
  }
}
