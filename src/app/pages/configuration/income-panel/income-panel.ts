import { Component, computed, effect, HostListener, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type IncomeFrequency = 'monthly' | 'biweekly' | 'weekly';

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
  frequency: IncomeFrequency;
}

const STORAGE_KEY = 'zero-budget.income-sources';
const PRIMARY_INCOME_STORAGE_KEY = 'zero-budget.primary-income';

@Component({
  imports: [FormsModule],
  selector: 'app-income-panel',
  styleUrl: './income-panel.css',
  templateUrl: './income-panel.html',
})
export class IncomePanel {
  readonly monthlyIncomeChange = output<number | null>();
  readonly incomeAmount = signal<number | null>(this.loadPrimaryIncome()?.amount ?? null);
  readonly incomeFrequency = signal<IncomeFrequency>(
    this.loadPrimaryIncome()?.frequency ?? 'monthly',
  );
  readonly incomeSources = signal<IncomeSource[]>(this.loadIncomeSources());
  incomeSourceName = '';
  incomeSourceAmount: number | null = null;
  incomeSourceFrequency: IncomeFrequency = 'monthly';
  showIncomeSourceForm = false;
  showIncomeDetails = false;
  showIncomePanel = this.incomeAmount() === null && this.incomeSources().length === 0;
  readonly incomePanelVisible = signal(this.showIncomePanel);
  readonly monthlyIncome = computed<number | null>(() => {
    const primary = this.incomeAmount();
    const primaryMonthly = primary === null
      ? null
      : primary * this.incomeMultiplier(this.incomeFrequency());
    const sourcesMonthly = this.incomeSources().reduce(
      (total, source) =>
        total + source.amount * this.incomeMultiplier(source.frequency),
      0,
    );
    if (primaryMonthly === null && sourcesMonthly === 0) {
      return null;
    }
    return (primaryMonthly ?? 0) + sourcesMonthly;
  });

  constructor() {
    effect(() => this.monthlyIncomeChange.emit(this.monthlyIncome()));
    effect(() => {
      this.savePrimaryIncome(this.incomeAmount(), this.incomeFrequency());
    });
  }

  @HostListener('edit-income')
  openIncomePanel(): void {
    this.incomePanelVisible.set(true);
    this.showIncomePanel = true;
    this.showIncomeDetails = true;
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);
  }

  monthlyIncomeSourceAmount(source: IncomeSource): number {
    return source.amount * this.incomeMultiplier(source.frequency);
  }

  addIncomeSource(): void {
    if (this.incomeSourceAmount === null || this.incomeSourceAmount < 0) {
      return;
    }

    const name = this.incomeSourceName.trim() || 'Income source';
    this.incomeSources.update((sources) => [
      ...sources,
      {
        id: this.createId(),
        name,
        amount: this.incomeSourceAmount ?? 0,
        frequency: this.incomeSourceFrequency,
      },
    ]);
    this.saveIncomeSources();
    this.incomeSourceName = '';
    this.incomeSourceAmount = null;
    this.incomeSourceFrequency = 'monthly';
    this.showIncomeSourceForm = false;
  }

  removeIncomeSource(id: string): void {
    this.incomeSources.update((sources) =>
      sources.filter((source) => source.id !== id),
    );
    this.saveIncomeSources();
  }

  private incomeMultiplier(frequency: IncomeFrequency): number {
    return {
      monthly: 1,
      biweekly: 26 / 12,
      weekly: 52 / 12,
    }[frequency];
  }

  private loadIncomeSources(): IncomeSource[] {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(STORAGE_KEY) ?? '[]',
      );
      return Array.isArray(parsed)
        ? parsed.filter(
            (item): item is IncomeSource =>
              typeof item === 'object' &&
              item !== null &&
              typeof item['id'] === 'string' &&
              typeof item['name'] === 'string' &&
              typeof item['amount'] === 'number' &&
              ['monthly', 'biweekly', 'weekly'].includes(item['frequency']),
          )
        : [];
    } catch {
      return [];
    }
  }

  private loadPrimaryIncome(): {
    amount: number | null;
    frequency: IncomeFrequency;
  } | null {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(PRIMARY_INCOME_STORAGE_KEY) ?? 'null',
      );
      if (typeof parsed !== 'object' || parsed === null) {
        return null;
      }
      const record = parsed as Record<string, unknown>;
      if (
        (record['amount'] !== null && typeof record['amount'] !== 'number') ||
        !['monthly', 'biweekly', 'weekly'].includes(String(record['frequency']))
      ) {
        return null;
      }
      return record as unknown as {
        amount: number | null;
        frequency: IncomeFrequency;
      };
    } catch {
      return null;
    }
  }

  private savePrimaryIncome(
    amount: number | null,
    frequency: IncomeFrequency,
  ): void {
    try {
      localStorage.setItem(
        PRIMARY_INCOME_STORAGE_KEY,
        JSON.stringify({ amount, frequency }),
      );
    } catch {
      // Keep in-memory income when browser storage is unavailable.
    }
  }

  private saveIncomeSources(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.incomeSources()));
    } catch {
      // Keep in-memory sources when browser storage is unavailable.
    }
  }

  private createId(): string {
    return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}
