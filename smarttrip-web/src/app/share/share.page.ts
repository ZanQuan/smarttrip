import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ShareService } from '../services/share.service';

@Component({
  selector: 'app-share',
  template: `
    <div class="st-body"><div class="st-container">
      @if (data(); as d) {
        <h1 class="st-display">{{ d.trip.title }}</h1>
        <p class="st-muted">{{ d.trip.city }} · {{ d.trip.startDate }} đến {{ d.trip.endDate }} · {{ d.trip.travelers }} người</p>
        @for (day of d.days; track $index) {
          <section class="st-card box">
            <h2 class="st-h3">Ngày {{ day['dayIndex'] }}</h2>
            @for (i of day['items']; track $index) {
              <p>{{ i.startTime }} · {{ i.placeNameSnapshot }}</p>
            }
          </section>
        }
      } @else {
        <p>{{ message() }}</p>
      }
    </div></div>`,
  styles: ':host { display: flex; flex-direction: column; height: 100%; } .st-container { padding-top: 24px; } .box { padding: 16px; margin-bottom: 12px; }',
})
export class SharePage {
  data = signal<Awaited<ReturnType<ShareService['getShared']>> | null>(null);
  message = signal('Đang tải...');

  constructor() {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('tripId') ?? '';
    inject(ShareService).getShared(id)
      .then((d) => this.data.set(d))
      .catch(() => this.message.set('Không xem được lộ trình này.'));
  }
}
