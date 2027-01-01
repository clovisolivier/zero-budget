import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from '../../models/category';
import {
  CategoryInUseError,
  CategoryNameConflictError,
  CategoryService,
  InvalidMonthlyTargetError,
} from '../../services/category.service';

@Component({
  imports: [FormsModule],
  selector: 'app-configuration',
  styleUrl: './configuration.css',
  templateUrl: './configuration.html',
})
export class Configuration {
  private readonly categoryService = inject(CategoryService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected name = '';
  protected targetMonthlyAmount: number | null = null;
  protected editingId: string | null = null;
  protected editName = '';
  protected editTargetMonthlyAmount: number | null = null;
  protected categoryError = '';

  protected createCategory(): void {
    const name = this.name.trim();
    if (
      !name ||
      this.targetMonthlyAmount === null ||
      this.targetMonthlyAmount < 0
    ) {
      return;
    }

    this.categoryError = '';
    try {
      this.categoryService.create({
        name,
        targetMonthlyAmount: this.targetMonthlyAmount,
      });
    } catch (error) {
      this.categoryError = this.categoryErrorMessage(error);
      return;
    }

    this.refreshCategories();
    this.name = '';
    this.targetMonthlyAmount = null;
  }

  protected startEditing(category: Category): void {
    this.categoryError = '';
    this.editingId = category.id;
    this.editName = category.name;
    this.editTargetMonthlyAmount = category.targetMonthlyAmount;
  }

  protected cancelEditing(): void {
    this.categoryError = '';
    this.editingId = null;
    this.editName = '';
    this.editTargetMonthlyAmount = null;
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
