import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the category page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Budget categories');
  });

  it('should render transaction controls', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Add transaction');
  });

  it('should resolve existing and orphaned transaction category names', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as unknown as {
      categories: { set(value: { id: string; name: string; allocatedAmount: number }[]): void };
      categoryNameFor(categoryId: string): string;
    };

    app.categories.set([
      { id: 'category-1', name: 'Alimentation', allocatedAmount: 500 },
    ]);

    expect(app.categoryNameFor('category-1')).toBe('Alimentation');
    expect(app.categoryNameFor('missing-category')).toBe(
      'Catégorie introuvable',
    );
  });
});
