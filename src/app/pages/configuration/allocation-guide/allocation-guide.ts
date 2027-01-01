import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-allocation-guide',
  styleUrl: './allocation-guide.css',
  templateUrl: './allocation-guide.html',
})
export class AllocationGuide {
  readonly unallocatedAmount = input.required<number>();
  readonly overAllocated = input(false);
  readonly allocateToEmergencyFund = output<void>();

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);
  }
}
