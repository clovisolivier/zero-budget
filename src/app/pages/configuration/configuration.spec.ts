import { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { Configuration } from './configuration';
import { IncomePanel } from './income-panel/income-panel';

function getIncomePanel(
  fixture: ComponentFixture<Configuration>,
): IncomePanel {
  fixture.detectChanges();
  return fixture.debugElement.query(By.directive(IncomePanel))
    .componentInstance as IncomePanel;
}

describe('Configuration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores the entered monthly target', () => {
    const fixture = TestBed.createComponent(Configuration);
    const component = fixture.componentInstance as unknown as {
      name: string;
      targetMonthlyAmount: number | null;
      createCategory(): void;
      categories: { (): { id: string; name: string; targetMonthlyAmount: number }[] };
    };

    component.name = 'Groceries';
    component.targetMonthlyAmount = 450;
    component.createCategory();

    expect(
      component.categories().find((category) => category.name === 'Groceries')
        ?.targetMonthlyAmount,
    ).toBe(450);
  });

  it('creates a category with a zero monthly target when the field is empty', () => {
    const fixture = TestBed.createComponent(Configuration);
    const component = fixture.componentInstance as unknown as {
      name: string;
      targetMonthlyAmount: number | null;
      createCategory(): void;
      categories: { (): { id: string; name: string; targetMonthlyAmount: number }[] };
    };

    component.name = 'Groceries';
    component.targetMonthlyAmount = null;
    component.createCategory();

    expect(
      component.categories().find((category) => category.name === 'Groceries')
        ?.targetMonthlyAmount,
    ).toBe(0);
  });

  it('does not render a month selector', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('input[type="month"]')).toBeNull();
  });

  it('renders a reset categories option', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('button.reset-button')?.textContent).toContain(
      'Reset categories',
    );
  });

  it('makes monthly expenses the primary page heading', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Monthly expenses');
  });

  it('explains that every dollar must be allocated', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.zero-budget-guide')?.textContent).toContain(
      'Give every dollar a job',
    );
  });

  it('hides the zero-budget guide when every dollar is allocated', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(3700);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.zero-budget-guide')).toBeNull();
  });

  it('makes the emergency-fund quick action explicit', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.emergency-allocate-button')?.textContent).toContain(
      'Allocate',
    );
    expect(compiled.querySelector('.manual-option')?.textContent).toContain(
      'Choose where it goes',
    );
  });

  it('visually focuses attention on remaining allocation', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.summary .needs-allocation')).not.toBeNull();
  });

  it('guides users when category targets exceed income', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(1000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.over-allocated')?.textContent).toContain(
      'lower one or more monthly targets',
    );
    expect(compiled.querySelector('.zero-budget-guide')?.textContent).toContain(
      'Reduce category targets',
    );
  });

  it('adds the remaining amount to the emergency fund', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);
    const component = fixture.componentInstance as unknown as {
      allocateRemainingToEmergencyFund(): void;
      categories: { (): Array<{ id: string; name: string; targetMonthlyAmount: number }> };
    };

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();
    component.allocateRemainingToEmergencyFund();

    const emergencyFund = component
      .categories()
      .find((category) => category.name === "Fond d'urgence");
    expect(emergencyFund?.targetMonthlyAmount).toBe(600);
  });

  it('creates the emergency fund before allocating remaining amount', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);
    const component = fixture.componentInstance as unknown as {
      allocateRemainingToEmergencyFund(): void;
      categories: { (): Array<{ id: string; name: string; targetMonthlyAmount: number }> };
      deleteCategory(id: string): void;
    };

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const categories = component.categories();
    const emergencyFund = categories.find(
      (category) => category.name === "Fond d'urgence",
    );
    if (emergencyFund) {
      component.deleteCategory(emergencyFund.id);
    }

    component.allocateRemainingToEmergencyFund();

    expect(
      component.categories().find(
        (category) => category.name === "Fond d'urgence",
      )?.targetMonthlyAmount,
    ).toBe(600);
  });

  it('shows primary and other income in one income section', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const incomePanel = compiled.querySelector('.income-panel');
    expect(incomePanel?.querySelector('input[name="incomeAmount"]')).not.toBeNull();
    expect(incomePanel?.querySelector('.add-income-source')).not.toBeNull();
  });

  it('keeps the income section compact', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.income-panel')?.textContent).toContain('Income');
  });

  it('allows income details to be opened on demand', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeSourceName = 'Tips';
    incomePanel.incomeSourceAmount = 100;
    incomePanel.addIncomeSource();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const detailsButton = compiled.querySelector('.income-details-button');
    expect(detailsButton?.textContent).toContain('View income details');
  });

  it('removes the income panel when hidden', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomePanelVisible.set(true);
    incomePanel.showIncomePanel = true;
    fixture.detectChanges();

    incomePanel.incomePanelVisible.set(false);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#income-panel')).toBeNull();
  });

  it('shows income details when edit mode opens', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeSourceName = 'Tips';
    incomePanel.incomeSourceAmount = 100;
    incomePanel.addIncomeSource();
    incomePanel.showIncomePanel = false;
    incomePanel.showIncomeDetails = false;

    incomePanel.openIncomePanel();

    expect(incomePanel.showIncomePanel).toBe(true);
    expect(incomePanel.showIncomeDetails).toBe(true);
  });

  it('starts with the income section hidden when primary income is saved', () => {
    localStorage.setItem(
      'zero-budget.primary-income',
      JSON.stringify({ amount: 4000, frequency: 'monthly' }),
    );

    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    expect(incomePanel.incomePanelVisible()).toBe(false);
  });

  it('shows monthly income instead of category count in the summary', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.income-summary')?.textContent).toContain(
      'Monthly income',
    );
  });

  it('shows the amount available to allocate from monthly salary', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);
    const component = fixture.componentInstance as unknown as {
      unallocatedAmount: { (): number | null };
    };

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    expect(component.unallocatedAmount()).toBe(300);
  });

  it('converts weekly and biweekly income to monthly amounts', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(1000);
    incomePanel.incomeFrequency.set('biweekly');
    expect(incomePanel.monthlyIncome()).toBeCloseTo(2166.67, 2);

    incomePanel.incomeFrequency.set('weekly');
    expect(incomePanel.monthlyIncome()).toBeCloseTo(4333.33, 2);
  });

  it('includes other income sources in monthly income', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(4000);
    incomePanel.incomeSourceName = 'Tips';
    incomePanel.incomeSourceAmount = 500;
    incomePanel.incomeSourceFrequency = 'weekly';
    incomePanel.addIncomeSource();

    expect(incomePanel.monthlyIncome()).toBeCloseTo(6166.67, 2);
  });

  it('allows an income source without a name', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeSourceName = '';
    incomePanel.incomeSourceAmount = 100;
    incomePanel.addIncomeSource();

    expect(incomePanel.incomeSources()[0].name).toBe('Income source');
  });

  it('shows a fully allocated state when every cent has a target', () => {
    const fixture = TestBed.createComponent(Configuration);
    const incomePanel = getIncomePanel(fixture);

    incomePanel.incomeAmount.set(3700);
    incomePanel.incomeFrequency.set('monthly');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.fully-allocated')?.textContent).toContain(
      'Fully allocated',
    );
    expect(compiled.querySelector('.fully-allocated')?.textContent).toContain(
      'Every dollar is allocated',
    );
  });


  it('makes category names and targets clickable for editing', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('button.editable-value').length).toBeGreaterThanOrEqual(2);
  });

  it('uses icon buttons for edit and delete actions', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const editButton = compiled.querySelector('button.icon-button:not(.danger)');
    const deleteButton = compiled.querySelector('button.icon-button.danger');

    expect(editButton?.getAttribute('aria-label')).toMatch(/^Edit /);
    expect(deleteButton?.getAttribute('aria-label')).toMatch(/^Delete /);
  });
});
