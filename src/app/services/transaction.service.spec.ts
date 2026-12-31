import { TestBed } from '@angular/core/testing';

import { TransactionService } from './transaction.service';

describe('TransactionService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('performs CRUD operations and persists them locally', () => {
    const service = TestBed.runInInjectionContext(
      () => new TransactionService(),
    );
    const created = service.create({
      categoryId: 'category-1',
      date: '2026-12-31',
      amount: 25,
      type: 'OUTFLOW',
      memo: 'Lunch',
    });

    expect(service.getById(created.id)).toEqual(created);
    expect(service.update(created.id, { amount: 30 })?.amount).toBe(30);

    const reloadedService = TestBed.runInInjectionContext(
      () => new TransactionService(),
    );
    expect(reloadedService.list()[0]?.amount).toBe(30);
    expect(reloadedService.delete(created.id)).toBe(true);
  });

  it('keeps working when browser storage throws', () => {
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('storage unavailable');
      });
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('storage unavailable');
      });

    const service = TestBed.runInInjectionContext(
      () => new TransactionService(),
    );
    const created = service.create({
      categoryId: 'category-1',
      date: '2026-12-31',
      amount: 25,
      type: 'INFLOW',
    });

    expect(service.getById(created.id)).toEqual(created);
    expect(service.delete(created.id)).toBe(true);

    getItem.mockRestore();
    setItem.mockRestore();
  });

  it('calculates a category balance', () => {
    const service = TestBed.runInInjectionContext(
      () => new TransactionService(),
    );
    service.create({
      categoryId: 'category-1',
      date: '2026-12-31',
      amount: 100,
      type: 'INFLOW',
    });
    service.create({
      categoryId: 'category-1',
      date: '2026-12-31',
      amount: 40,
      type: 'OUTFLOW',
    });

    const balance = service.list().reduce(
      (total, transaction) =>
        total +
        (transaction.type === 'INFLOW'
          ? transaction.amount
          : -transaction.amount),
      0,
    );

    expect(balance).toBe(60);
  });
});
