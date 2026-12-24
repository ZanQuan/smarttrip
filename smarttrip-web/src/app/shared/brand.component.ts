import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `<span class="brand" [class.inverse]="inverse()">
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" [attr.fill]="inverse() ? '#ffffff' : '#0B6E78'" />
      <path
        d="M16 6.5c-4 0-7 3-7 6.8 0 4.7 5.2 9.6 6.4 10.6.4.3.8.3 1.2 0 1.2-1 6.4-5.9 6.4-10.6 0-3.8-3-6.8-7-6.8Z"
        [attr.fill]="inverse() ? '#0B6E78' : '#ffffff'"
      />
      <circle cx="16" cy="13.2" r="2.6" fill="#C94A1B" />
    </svg>
    <span class="text">Smart <b>Trip</b></span>
  </span>`,
  styles: [
    `
      .brand { display: inline-flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 700; color: var(--st-ink); }
      .brand b { color: var(--st-teal); font-weight: 700; margin-left: 2px; }
      .brand.inverse { color: #fff; font-size: 22px; }
      .brand.inverse b { color: #cde8ea; }
    `,
  ],
})
export class BrandComponent {
  inverse = input(false);
}