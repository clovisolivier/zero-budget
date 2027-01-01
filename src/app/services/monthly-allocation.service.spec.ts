import { TestBed } from '@angular/core/testing';

import {
  calculateMonthlyReallocation,
  MonthlyAllocationService,
} from './monthly-allocation.service';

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

  it('calculates a monthly reallocation without mutating source data', () => {
    expect(calculateMonthlyReallocation(500, 200, 125)).toEqual({
      sourceAmount: 375,
      destinationAmount: 325,
    });
  });

  it('rejects invalid and insufficient reallocations', () => {
    expect(() => calculateMonthlyReallocation(100, 0, 0)).toThrow();
    expect(() => calculateMonthlyReallocation(100, 0, 101)).toThrow();
  });

  it('transfers allocations between categories and persists them', () => {
    const service = TestBed.runInInjectionContext(
      () => new MonthlyAllocationService(),
    );
    service.set('category-1', '2026-12', 500);
    service.set('category-2', '2026-12', 200);

    service.transfer('category-1', 'category-2', '2026-12', 125);

    expect(service.get('category-1', '2026-12')).toBe(375);
    expect(service.get('category-2', '2026-12')).toBe(325);

    const reloadedService = TestBed.runInInjectionContext(
      () => new MonthlyAllocationService(),
    );
    expect(reloadedService.get('category-1', '2026-12')).toBe(375);
    expect(reloadedService.get('category-2', '2026-12')).toBe(325);
  });

  it('supports moving allocations to and from unallocated', () => {
    const service = TestBed.runInInjectionContext(
      () => new MonthlyAllocationService(),
    );
    service.set('category-1', '2026-12', 500);

    service.transfer('category-1', null, '2026-12', 125);
    expect(service.get('category-1', '2026-12')).toBe(375);

    service.transfer(null, 'category-1', '2026-12', 75);
    expect(service.get('category-1', '2026-12')).toBe(450);
  });
});
