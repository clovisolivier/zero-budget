import { TestBed } from '@angular/core/testing';

import {
  CategoriesInUseError,
  CategoryInUseError,
  CategoryNameConflictError,
  CategoryService,
} from './category.service';
import { TransactionService } from './transaction.service';

describe('CategoryService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds the default categories with monthly targets', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);

    expect(service.list()).toHaveLength(13);
    expect(service.list()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Logement',
          targetMonthlyAmount: 1500,
        }),
        expect.objectContaining({
          name: "Fond d'urgence",
          targetMonthlyAmount: 300,
        }),
      ]),
    );
  });

  it('converts bimonthly and annual expense amounts to monthly targets', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);

    const bimonthly = service.create({
      name: 'Car insurance',
      targetMonthlyAmount: 200,
      targetAmount: 200,
      targetFrequency: 'bimonthly',
    });
    const annual = service.create({
      name: 'Property tax',
      targetMonthlyAmount: 1200,
      targetAmount: 1200,
      targetFrequency: 'annual',
    });

    expect(bimonthly.targetMonthlyAmount).toBe(100);
    expect(annual.targetMonthlyAmount).toBe(100);
  });

  it('resets categories to defaults', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    service.create({ name: 'Custom', targetMonthlyAmount: 25 });

    const resetCategories = service.reset();

    expect(resetCategories).toHaveLength(13);
    expect(resetCategories).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Custom' })]),
    );
  });

  it('does not reset categories while transactions exist', () => {
    const transactionService = TestBed.inject(TransactionService);
    const service = new CategoryService(transactionService);
    const category = service.create({ name: 'Custom', targetMonthlyAmount: 25 });
    transactionService.create({
      categoryId: category.id,
      date: '2027-01-01',
      amount: 10,
      type: 'OUTFLOW',
    });

    expect(() => service.reset()).toThrow(CategoriesInUseError);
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
    expect(reloadedService.getById(created.id)?.targetMonthlyAmount).toBe(600);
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
      name: 'Travel',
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
      name: 'Transport custom',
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
      name: 'Alimentation custom',
      targetMonthlyAmount: 500,
    });

    expect(() =>
      service.create({
        name: ' alimentation custom ',
        targetMonthlyAmount: 600,
      }),
    ).toThrow(CategoryNameConflictError);

    expect(
      service.update(first.id, { name: '  alimentation custom  ' })?.name,
    ).toBe('alimentation custom');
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
