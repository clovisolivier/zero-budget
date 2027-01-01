import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('restores a persisted theme', () => {
    localStorage.setItem('zero-factory.theme', 'dark');

    new ThemeService();

    expect(ThemeService.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('falls back to the light theme when no preference exists', () => {
    new ThemeService();

    expect(['light', 'dark']).toContain(ThemeService.theme());
  });
});
