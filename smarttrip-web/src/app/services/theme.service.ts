import { Injectable } from '@angular/core';

export type Theme = 'system' | 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private media = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    this.media.addEventListener('change', () => this.apply());
    this.apply();
  }

  current(): Theme {
    return (localStorage.getItem('theme') as Theme | null) ?? 'system';
  }

  set(theme: Theme): void {
    localStorage.setItem('theme', theme);
    this.apply();
  }

  private apply(): void {
    const t = this.current();
    document.documentElement.classList.toggle(
      'ion-palette-dark', t === 'dark' || (t === 'system' && this.media.matches));
  }
}