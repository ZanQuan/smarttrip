import { Component, inject, signal } from '@angular/core';
import type { OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { ConfirmationResult } from 'firebase/auth';

import { PhoneVerifyService } from '../services/phone-verify.service';

@Component({
  selector: 'app-verify-phone',
  host: { class: 'ion-page' },
  imports: [RouterLink],
  template: `
    <div class="st-body">
      <div class="st-container" style="max-width: 420px; padding-top: 48px">
        <h1 class="st-display">Xác minh số điện thoại</h1>

        @if (verified()) {
          <p>Đã xác minh số {{ verified() }}.</p>
          <button type="button" class="st-btn st-btn--primary" (click)="done()">Tiếp tục</button>
        } @else {
          <label for="phone">Số điện thoại</label>
          <input id="phone" class="st-input" type="tel" placeholder="0912345678" #phone />
          <button type="button" class="st-btn st-btn--primary" style="margin-top: 12px"
            [disabled]="busy() || wait() > 0" (click)="send(phone.value)">
            {{ wait() > 0 ? 'Gửi lại sau ' + wait() + ' giây' : 'Gửi mã OTP' }}
          </button>

          @if (sent()) {
            <label for="code" style="display: block; margin-top: 16px">Mã 6 số</label>
            <input id="code" class="st-input" inputmode="numeric" maxlength="6"
              autocomplete="one-time-code" #code />
            <button type="button" class="st-btn st-btn--teal" style="margin-top: 12px"
              [disabled]="busy()" (click)="check(code.value)">Xác minh</button>
          }
          <p><a routerLink="/home">Để sau</a></p>
        }

        @if (error()) { <p class="st-field-error" role="alert">{{ error() }}</p> }
        <div id="recaptcha-box"></div>
      </div>
    </div>
  `,
})
export class VerifyPhonePage implements OnInit, OnDestroy {
  private service = inject(PhoneVerifyService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmation?: ConfirmationResult;
  private timer?: ReturnType<typeof setInterval>;

  verified = signal<string | null>(null);
  sent = signal(false);
  busy = signal(false);
  wait = signal(0);
  error = signal('');

  async ngOnInit(): Promise<void> {
    this.verified.set(await this.service.currentPhone());
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  async send(input: string): Promise<void> {
    const phone = this.service.normalize(input);
    if (!phone) { this.error.set('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.'); return; }
    await this.run(async () => {
      this.confirmation = await this.service.sendCode(phone, 'recaptcha-box');
      this.sent.set(true);
      this.countdown();
    });
  }

  async check(code: string): Promise<void> {
    if (!/^\d{6}$/.test(code.trim())) { this.error.set('Mã OTP gồm 6 chữ số.'); return; }
    await this.run(async () => {
      await this.service.confirm(this.confirmation!, code.trim());
      this.verified.set(await this.service.currentPhone());
    });
  }

  done(): void {
    void this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/home');
  }

  private countdown(): void {
    clearInterval(this.timer);
    this.wait.set(60);
    this.timer = setInterval(() => {
      this.wait.update((s) => s - 1);
      if (this.wait() <= 0) clearInterval(this.timer);
    }, 1000);
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try { await task(); } catch (e) { this.error.set(this.service.message(e)); }
    finally { this.busy.set(false); }
  }
}