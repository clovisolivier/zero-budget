import { TestBed } from '@angular/core/testing';

import { MonthlyAllocationService } from './monthly-allocation.service';
import {
  applyBudgetTemplate,
  BudgetTemplateService,
} from './budget-template.service';

describe('BudgetTemplateService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates missing allocations from the template', () => {
    const template = [
      { categoryId: 'category-1', targetAmount: 500 },
      { categoryId: 'category-2', targetAmount: 300 },
    ];
    const allocations = [
      {
        categoryId: 'category-1',
        month: '2027-02',
        allocatedAmount: 425,
      },
    ];

    expect(applyBudgetTemplate(template, allocations, '2027-02')).toEqual([
      {
        categoryId: 'category-2',
        month: '2027-02',
        allocatedAmount: 300,
      },
    ]);
  });

  it('persists targets and applies them to a month', () => {
    const allocationService = TestBed.inject(MonthlyAllocationService);
    const templateService = TestBed.inject(BudgetTemplateService);
    templateService.set('category-1', 500);
    templateService.set('category-2', 300);

    expect(templateService.apply('2027-02')).toBe(2);
    expect(allocationService.get('category-1', '2027-02')).toBe(500);
    expect(allocationService.get('category-2', '2027-02')).toBe(300);

    const reloadedTemplateService = TestBed.runInInjectionContext(
      () => new BudgetTemplateService(),
    );
    expect(reloadedTemplateService.get('category-1')).toBe(500);
  });
});
