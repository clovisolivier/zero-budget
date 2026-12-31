import { TestBed } from '@angular/core/testing';

import { MonthlyAllocationService } from './monthly-allocation.service';

describe('MonthlyAllocationService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns zero and persists distinct allocations by month', () => {
    const service = TestBed.runInInjectionContext(
      () => new MonthlyAllocationService(),
    );

    expect(service.get('category-1', '2026-12')).toBe(0);
    service.set('category-1', '2026-12', 500);
    service.set('category-1', '2027-01', 750);

    const reloadedService = TestBed.runInInjectionContext(
      () => new MonthlyAllocationService(),
    );
    expect(reloadedService.get('category-1', '2026-12')).toBe(500);
    expect(reloadedService.get('category-1', '2027-01')).toBe(750);
  });
});
