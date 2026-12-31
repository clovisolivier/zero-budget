import { TestBed } from '@angular/core/testing';

import { Configuration } from './configuration';

describe('Configuration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores the entered allocation for the active month', () => {
    const fixture = TestBed.createComponent(Configuration);
    const component = fixture.componentInstance as unknown as {
      name: string;
      allocatedAmount: number | null;
      activeMonth: string;
      createCategory(): void;
      allocationFor(categoryId: string): number;
      categories: { (): { id: string }[] };
    };

    component.name = 'Groceries';
    component.allocatedAmount = 450;
    component.activeMonth = '2026-12';
    component.createCategory();

    const categoryId = component.categories()[0].id;
    expect(component.allocationFor(categoryId)).toBe(450);
  });
});
