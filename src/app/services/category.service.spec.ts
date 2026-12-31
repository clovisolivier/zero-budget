import { TestBed } from '@angular/core/testing';

import {
  CategoryNameConflictError,
  CategoryService,
} from './category.service';

describe('CategoryService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('performs CRUD operations and persists them locally', () => {
    const service = TestBed.runInInjectionContext(() => new CategoryService());
    const created = service.create({
      name: 'Groceries',
      allocatedAmount: 500,
    });

    expect(service.getById(created.id)).toEqual(created);

    const updated = service.update(created.id, { allocatedAmount: 600 });
    expect(updated?.allocatedAmount).toBe(600);

    const reloadedService = TestBed.runInInjectionContext(
      () => new CategoryService(),
    );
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

    const service = TestBed.runInInjectionContext(() => new CategoryService());
    const created = service.create({
      name: 'Transport',
      allocatedAmount: 200,
    });

    expect(service.getById(created.id)).toEqual(created);
    expect(service.update(created.id, { name: 'Travel' })?.name).toBe('Travel');
    expect(service.delete(created.id)).toBe(true);

    getItem.mockRestore();
    setItem.mockRestore();
  });

  it('rejects normalized duplicate names but allows renaming to the same name', () => {
    const service = TestBed.runInInjectionContext(() => new CategoryService());
    const first = service.create({
      name: 'Alimentation',
      allocatedAmount: 500,
    });

    expect(() =>
      service.create({
        name: ' alimentation ',
        allocatedAmount: 600,
      }),
    ).toThrow(CategoryNameConflictError);

    expect(
      service.update(first.id, { name: '  alimentation  ' })?.name,
    ).toBe('alimentation');
  });
});
