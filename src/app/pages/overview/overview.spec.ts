import { TestBed } from '@angular/core/testing';

import { CategoryService } from '../../services/category.service';
import { MonthlyAllocationService } from '../../services/monthly-allocation.service';
import { TransactionService } from '../../services/transaction.service';
import { Overview } from './overview';

describe('Overview', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows monthly allocation, transactions, and net balance by category', () => {
    const categoryService = TestBed.inject(CategoryService);
    const allocationService = TestBed.inject(MonthlyAllocationService);
    const transactionService = TestBed.inject(TransactionService);
    const category = categoryService.create({
      name: 'Groceries',
      targetMonthlyAmount: 500,
    });
    allocationService.set(category.id, '2026-12', 450);
    transactionService.create({
      categoryId: category.id,
      date: '2026-12-02',
      amount: 50,
      type: 'INFLOW',
    });
    transactionService.create({
      categoryId: category.id,
      date: '2026-12-03',
      amount: 120,
      type: 'OUTFLOW',
    });
    transactionService.create({
      categoryId: category.id,
      date: '2027-01-03',
      amount: 999,
      type: 'OUTFLOW',
    });

    const fixture = TestBed.createComponent(Overview);
    const component = fixture.componentInstance as unknown as {
      activeMonth: string;
      changeMonth(): void;
      summaries: {
        (): Array<{
          allocation: number;
          inflow: number;
          outflow: number;
          balance: number;
        }>;
      };
    };
    component.activeMonth = '2026-12';
    component.changeMonth();

    const summary = component
      .summaries()
      .find((item) => item.allocation === 450);
    expect(summary).toBeDefined();
    if (!summary) {
      throw new Error('Expected the Groceries summary');
    }
    expect({
      allocation: summary.allocation,
      inflow: summary.inflow,
      outflow: summary.outflow,
      balance: summary.balance,
    }).toEqual({
      allocation: 450,
      inflow: 50,
      outflow: 120,
      balance: 380,
    });
  });
});
