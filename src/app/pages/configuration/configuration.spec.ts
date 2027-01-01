import { TestBed } from '@angular/core/testing';

import { Configuration } from './configuration';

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
      categories: { (): { id: string; targetMonthlyAmount: number }[] };
    };

    component.name = 'Groceries';
    component.targetMonthlyAmount = 450;
    component.createCategory();

    expect(component.categories()[0].targetMonthlyAmount).toBe(450);
  });

  it('creates a category with a zero monthly target when the field is empty', () => {
    const fixture = TestBed.createComponent(Configuration);
    const component = fixture.componentInstance as unknown as {
      name: string;
      targetMonthlyAmount: number | null;
      createCategory(): void;
      categories: { (): { id: string; targetMonthlyAmount: number }[] };
    };

    component.name = 'Groceries';
    component.targetMonthlyAmount = null;
    component.createCategory();

    expect(component.categories()[0].targetMonthlyAmount).toBe(0);
  });

  it('does not render a month selector', () => {
    const fixture = TestBed.createComponent(Configuration);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('input[type="month"]')).toBeNull();
  });
});
