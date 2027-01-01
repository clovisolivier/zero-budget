import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-allocation-summary',
  styleUrl: './allocation-summary.css',
  templateUrl: './allocation-summary.html',
})
export class AllocationSummary {
  readonly categoryCount = input.required<number>();
  readonly totalMonthlyTarget = input.required<number>();
  readonly unallocatedAmount = input<number | null>(null);
  readonly monthlyIncome = input<number | null>(null);
  readonly editIncome = output<void>();

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);
  }
}
