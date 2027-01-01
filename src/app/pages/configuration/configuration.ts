import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from '../../models/category';
import {
  CategoryInUseError,
  CategoryNameConflictError,
  CategoryService,
} from '../../services/category.service';
import { BudgetTemplateService } from '../../services/budget-template.service';
import { MonthlyAllocationService } from '../../services/monthly-allocation.service';

@Component({
  imports: [FormsModule],
  selector: 'app-configuration',
  styleUrl: './configuration.css',
  templateUrl: './configuration.html',
})
export class Configuration {
  private readonly categoryService = inject(CategoryService);
  private readonly monthlyAllocationService = inject(MonthlyAllocationService);
  private readonly budgetTemplateService = inject(BudgetTemplateService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected name = '';
  protected allocatedAmount: number | null = null;
  protected editingId: string | null = null;
  protected editName = '';
  protected editAllocatedAmount: number | null = null;
  protected categoryError = '';
  protected activeMonth = new Date().toISOString().slice(0, 7);
  protected allocationValues: Record<string, number | null> = {};
  protected templateValues: Record<string, number | null> = {};
  protected transferFrom = '';
  protected transferTo = '';
  protected transferAmount: number | null = null;
  protected transferMessage = '';
  protected transferError = '';

  constructor() {
    this.applyTemplateToCurrentMonth();
    this.refreshAllocationValues();
    this.refreshTemplateValues();
  }

  protected createCategory(): void {
    const name = this.name.trim();
    if (!name || this.allocatedAmount === null) {
      return;
    }

    this.categoryError = '';
    try {
      const category = this.categoryService.create({
        name,
        allocatedAmount: this.allocatedAmount,
      });
      this.monthlyAllocationService.set(
        category.id,
        this.activeMonth,
        this.allocatedAmount,
      );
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
    this.applyTemplateToCurrentMonth();
    this.refreshAllocationValues();
  }

  protected saveTemplate(categoryId: string): void {
    const amount = this.templateValues[categoryId];
    if (amount === null || amount === undefined || amount < 0) {
      return;
    }

    this.budgetTemplateService.set(categoryId, amount);
  }

  protected applyTemplate(): void {
    this.budgetTemplateService.apply(this.activeMonth);
    this.refreshAllocationValues();
  }

  protected reallocate(): void {
    this.transferMessage = '';
    this.transferError = '';

    if (this.transferAmount === null) {
      this.transferError = 'Enter a transfer amount.';
      return;
    }

    try {
      this.monthlyAllocationService.transfer(
        this.transferFrom || null,
        this.transferTo || null,
        this.activeMonth,
        this.transferAmount,
      );
      this.transferMessage = 'Allocation transferred successfully.';
      this.transferAmount = null;
      this.refreshAllocationValues();
    } catch (error) {
      this.transferError =
        error instanceof Error ? error.message : 'Unable to transfer allocation.';
    }
  }

  protected allocationFor(categoryId: string): number {
    return this.monthlyAllocationService.get(categoryId, this.activeMonth);
  }

  protected saveAllocation(categoryId: string): void {
    const amount = this.allocationValues[categoryId];
    if (amount === null || amount === undefined) {
      return;
    }

    this.monthlyAllocationService.set(categoryId, this.activeMonth, amount);
  }

  private refreshCategories(): void {
    this.categories.set(this.categoryService.list());
    this.refreshAllocationValues();
    this.refreshTemplateValues();
  }

  private refreshAllocationValues(): void {
    this.allocationValues = Object.fromEntries(
      this.categories().map((category) => [
        category.id,
        this.allocationFor(category.id),
      ]),
    );
  }

  private refreshTemplateValues(): void {
    this.templateValues = Object.fromEntries(
      this.categories().map((category) => [
        category.id,
        this.budgetTemplateService.get(category.id),
      ]),
    );
  }

  private applyTemplateToCurrentMonth(): void {
    const currentMonth = new Date().toISOString().slice(0, 7);
    if (this.activeMonth >= currentMonth) {
      this.budgetTemplateService.apply(this.activeMonth);
    }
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
}
