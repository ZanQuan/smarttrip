import { Component, output, signal } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import { IonButton } from '@ionic/angular';

@Component({
  selector: 'app-offline',
  imports: [IonButton],
  template: `
    @if (offline()) {
      <div class="st-alert">
        <span>{{ message() }}</span>
        <ion-button fill="clear" type="button" class="st-btn st-btn--teal" (click)="check()">Thử lại</ion-button>
      </div>
    }
  `,
  styles: '.st-alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }',
})
export class OfflineComponent implements OnDestroy {
  retry = output<void>();
  offline = signal(!navigator.onLine);
  message = signal('Mất kết nối mạng.');

  private update = (): void => {
    this.offline.set(!navigator.onLine);
    this.message.set('Mất kết nối mạng.');
  };

  constructor() {
    window.addEventListener('online', this.onOnline);
    window.addEventListener('offline', this.update);
  }

  ngOnDestroy(): void {
    window.removeEventListener('online', this.onOnline);
    window.removeEventListener('offline', this.update);
  }

  check(): void {
    if (!navigator.onLine) {
      this.message.set('Vẫn chưa có mạng, hãy kiểm tra kết nối.');
      return;
    }
    this.onOnline();
  }

  private onOnline = (): void => {
    this.offline.set(false);
    this.retry.emit();
  };
}