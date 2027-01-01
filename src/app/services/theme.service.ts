import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'zero-factory.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  static readonly theme = signal<Theme>('light');

  constructor() {
    const theme = this.load();
    ThemeService.theme.set(theme);
    this.apply(theme);
  }

  toggle(): void {
    const theme: Theme = ThemeService.theme() === 'dark' ? 'light' : 'dark';
    ThemeService.theme.set(theme);
    this.apply(theme);

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The current in-memory theme remains active when browser storage is unavailable.
    }
  }

  private load(): Theme {
    try {
      const storedTheme = localStorage.getItem(STORAGE_KEY);
      if (storedTheme === 'light' || storedTheme === 'dark') {
        return storedTheme;
      }
    } catch {
      // Fall back to the system preference.
    }

    return typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  private apply(theme: Theme): void {
    document.documentElement.dataset['theme'] = theme;
  }
}
