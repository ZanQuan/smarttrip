import { Component, computed, inject, signal, viewChild } from '@angular/core';
import type { AfterViewInit, ElementRef, OnDestroy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonSpinner } from '@ionic/angular';
import * as L from 'leaflet';

import type { Place, PlaceCategory } from '../models/place.model';
import type { Trip } from '../models/trip.model';
import { PlaceService } from '../services/place.service';
import { TripViewService, type TripDay } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';
import { NavComponent } from '../shared/nav.component';

type Kind = 'FOOD' | 'STAY' | 'CAFE';

const DA_LAT: L.LatLngExpression = [11.9404, 108.4583];
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const LABELS: Record<PlaceCategory, string> = {
  ATTRACTION: 'Tham quan', RESTAURANT: 'Ăn uống', HOTEL: 'Lưu trú',
};

@Component({
  selector: 'app-trip-map',
  templateUrl: 'trip-map.page.html',
  styleUrls: ['trip-map.page.scss'],
  imports: [NavComponent, RouterLink, IonSpinner],
})
export class TripMapPage implements AfterViewInit, OnDestroy {
  private views = inject(TripViewService);
  private trips = inject(TripService);
  private placeService = inject(PlaceService);
  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private map?: L.Map;
  private layer = L.layerGroup();

  readonly tripId = inject(ActivatedRoute).snapshot.paramMap.get('tripId') ?? '';
  readonly kinds: { value: Kind; label: string }[] = [
    { value: 'FOOD', label: 'Ăn uống' },
    { value: 'STAY', label: 'Lưu trú' },
    { value: 'CAFE', label: 'Cà phê' },
  ];

  trip = signal<Trip | null>(null);
  days = signal<TripDay[]>([]);
  places = signal<Place[]>([]);
  selected = signal(0);
  stop = signal(0);
  kind = signal<Kind>('FOOD');
  loading = signal(true);
  error = signal('');

  items = computed(() => this.days()[this.selected()]?.items ?? []);
  current = computed(() => this.items()[this.stop()]);

  nearby = computed(() => {
    const c = this.current();
    if (!c) return [];
    const from = L.latLng(c.lat, c.lng);
    return this.places()
      .filter((p) => p.placeId !== c.placeId && this.matches(p))
      .map((p) => ({
        place: p,
        km: from.distanceTo([p.location.latitude, p.location.longitude]) / 1000,
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  });

  detail = computed(() => {
    const c = this.current();
    const day = this.days()[this.selected()];
    if (!c || !day) return '';
    const place = this.places().find((p) => p.placeId === c.placeId);
    const hours = place?.openingHours?.[DAYS[new Date(day.date).getUTCDay()]];
    const price = c.estimatedCost ? `${c.estimatedCost.toLocaleString('vi-VN')}đ` : 'Miễn phí';
    return hours ? `Mở đến ${hours.close} · ${price}` : price;
  });

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl().nativeElement).setView(DA_LAT, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      referrerPolicy: 'strict-origin-when-cross-origin',
      attribution: '© OpenStreetMap',
    }).addTo(this.map);
    this.layer.addTo(this.map);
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
      const [trip, days] = await Promise.all([
        this.trips.get(this.tripId),
        this.views.getDays(this.tripId),
      ]);
      this.trip.set(trip);
      this.days.set(days);
      if (trip) this.places.set(await this.placeService.search(trip.city));
      this.selectDay(0);
    } catch {
      this.error.set('Không tải được lộ trình.');
    } finally {
      this.loading.set(false);
    }
  }

  selectDay(index: number): void {
    this.selected.set(index);
    this.stop.set(0);
    this.draw(true);
  }

  selectStop(index: number): void {
    this.stop.set(index);
    this.draw(false);
  }

  selectKind(kind: Kind): void {
    this.kind.set(kind);
    this.draw(false);
  }

  categoryText(c: string): string {
    return LABELS[c as PlaceCategory] ?? c;
  }

  meters(km: number): string {
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
  }

  private matches(p: Place): boolean {
    if (this.kind() === 'STAY') return p.category === 'HOTEL';
    const cafe = /cafe|café|coffee|cà phê/i.test(`${p.name} ${p.tags.join(' ')}`);
    return this.kind() === 'CAFE' ? cafe : p.category === 'RESTAURANT' && !cafe;
  }

  private draw(fit: boolean): void {
    this.layer.clearLayers();
    if (!this.map) return;
    const points = this.items().map((i) => L.latLng(i.lat, i.lng));

    if (points.length > 1) {
      L.polyline(points, { color: '#3b6b76', weight: 4, dashArray: '2 9' }).addTo(this.layer);
    }
    points.forEach((point, idx) => {
      L.marker(point, {
        icon: L.divIcon({
          className: 'num-marker',
          html: `<span>${idx + 1}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      })
        .on('click', () => this.selectStop(idx))
        .addTo(this.layer);
    });
    this.nearby().forEach((n) => {
      L.circleMarker([n.place.location.latitude, n.place.location.longitude], {
        radius: 7, color: '#fff', weight: 2, fillColor: '#b4532c', fillOpacity: 1,
      }).addTo(this.layer);
    });
    if (fit && points.length) {
      this.map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 16 });
    }
  }
}