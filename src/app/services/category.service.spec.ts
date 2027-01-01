import { TestBed } from '@angular/core/testing';

import {
  CategoryInUseError,
  CategoryNameConflictError,
  CategoryService,
} from './category.service';
import { TransactionService } from './transaction.service';

describe('CategoryService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('performs CRUD operations and persists them locally', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    const created = service.create({
      name: 'Groceries',
      targetMonthlyAmount: 500,
    });

    expect(service.getById(created.id)).toEqual(created);

    const updated = service.update(created.id, { targetMonthlyAmount: 600 });
    expect(updated?.targetMonthlyAmount).toBe(600);

    const reloadedService = new CategoryService(transactionService);
    expect(reloadedService.list()).toEqual([updated]);
    expect(reloadedService.delete(created.id)).toBe(true);
  });

  it('keeps working when browser storage throws', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    const created = service.create({
      name: 'Transport',
      targetMonthlyAmount: 200,
    });

    expect(service.getById(created.id)).toEqual(created);
    expect(service.update(created.id, { name: 'Travel' })?.name).toBe('Travel');
    expect(service.delete(created.id)).toBe(true);

    getItem.mockRestore();
    setItem.mockRestore();
  });

  it('blocks deleting a category referenced by a transaction', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    const category = service.create({
      name: 'Transport',
      targetMonthlyAmount: 200,
    });
    transactionService.create({
      categoryId: category.id,
      date: '2026-12-31',
      amount: 25,
      type: 'OUTFLOW',
    });

    expect(() => service.delete(category.id)).toThrow(CategoryInUseError);
    expect(service.getById(category.id)).toEqual(category);
  });

  it('rejects normalized duplicate names but allows renaming to the same name', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    const first = service.create({
      name: 'Alimentation',
      targetMonthlyAmount: 500,
    });

    expect(() =>
      service.create({
        name: ' alimentation ',
        targetMonthlyAmount: 600,
      }),
    ).toThrow(CategoryNameConflictError);

    expect(
      service.update(first.id, { name: '  alimentation  ' })?.name,
    ).toBe('alimentation');
  });

  it('rejects missing, negative, and non-finite monthly targets', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);

    expect(() =>
      service.create({
        name: 'Invalid',
        targetMonthlyAmount: Number.NaN,
      }),
    ).toThrow();
    expect(() =>
      service.create({
        name: 'Invalid',
        targetMonthlyAmount: -1,
      }),
    ).toThrow();
  });
});
