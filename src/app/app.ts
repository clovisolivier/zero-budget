import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category } from './models/category';
import { CategoryService } from './services/category.service';

@Component({
  imports: [FormsModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly categoryService = inject(CategoryService);

  protected readonly categories = signal<Category[]>(this.categoryService.list());
  protected name = '';
  protected allocatedAmount: number | null = null;
  protected editingId: string | null = null;
  protected editName = '';
  protected editAllocatedAmount: number | null = null;

  protected createCategory(): void {
    const name = this.name.trim();
    if (!name || this.allocatedAmount === null) {
      return;
    }

    this.categoryService.create({
      name,
      allocatedAmount: this.allocatedAmount,
    });
    this.refreshCategories();
    this.name = '';
    this.allocatedAmount = null;
  }

  protected startEditing(category: Category): void {
    this.editingId = category.id;
    this.editName = category.name;
    this.editAllocatedAmount = category.allocatedAmount;
  }

  protected cancelEditing(): void {
    this.editingId = null;
    this.editName = '';
    this.editAllocatedAmount = null;
  }

  protected updateCategory(id: string): void {
    const name = this.editName.trim();
    if (!name || this.editAllocatedAmount === null) {
      return;
    }

    this.categoryService.update(id, {
      name,
      allocatedAmount: this.editAllocatedAmount,
    });
    this.refreshCategories();
    this.cancelEditing();
  }

  protected deleteCategory(id: string): void {
    this.categoryService.delete(id);
    this.refreshCategories();
  }

  private refreshCategories(): void {
    this.categories.set(this.categoryService.list());
  }
}
