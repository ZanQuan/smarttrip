import { Component, computed, inject, signal, viewChild } from '@angular/core';
import type { AfterViewInit, OnDestroy , ElementRef} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonChip, IonLabel, IonSpinner, IonText,
} from '@ionic/angular';
import * as L from 'leaflet';

import { TripViewService, type TripDay } from '../services/trip-view.service';

const DA_LAT: L.LatLngExpression = [11.9404, 108.4583];

@Component({
  selector: 'app-trip-map',
  templateUrl: 'trip-map.page.html',
  styleUrls: ['trip-map.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonChip, IonLabel, IonSpinner, IonText,
  ],
})
export class TripMapPage implements AfterViewInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private views = inject(TripViewService);
  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  private map?: L.Map;
  private layer = L.layerGroup();

  readonly tripId = this.route.snapshot.paramMap.get('tripId') ?? '';
  days = signal<TripDay[]>([]);
  selected = signal(0);
  loading = signal(true);
  error = signal('');

  selectedDay = computed<TripDay | undefined>(() => this.days()[this.selected()]);

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl().nativeElement).setView(DA_LAT, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(this.map);
    this.layer.addTo(this.map);
    // trang Ionic có hiệu ứng chuyển cảnh nên cần tính lại kích thước bản đồ
    setTimeout(() => this.map?.invalidateSize(), 300);

    void this.load();
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.days.set(await this.views.getDays(this.tripId));
      this.selected.set(0);
      this.draw();
    } catch {
      this.error.set('Không tải được lộ trình.');
    } finally {
      this.loading.set(false);
    }
  }

  selectDay(index: number): void {
    this.selected.set(index);
    this.draw();
  }

  private draw(): void {
    this.layer.clearLayers();
    const day = this.selectedDay();
    if (!day || !this.map) return;

    const points = day.items.map((i) => L.latLng(i.lat, i.lng));

    day.items.forEach((item, idx) => {
      const popup = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.placeNameSnapshot;
      const time = document.createElement('div');
      time.textContent = item.startTime;
      popup.append(title, time);

      L.marker(points[idx], {
        icon: L.divIcon({
          className: 'num-marker',
          html: `<span>${idx + 1}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      })
        .bindPopup(popup)
        .addTo(this.layer);
    });

    if (points.length > 1) {
      L.polyline(points, { color: '#0B6E78', weight: 4 }).addTo(this.layer);
    }
    if (points.length > 0) {
      this.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
    }
  }
}