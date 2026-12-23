import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
} from '@ionic/angular';

import type { PlaceCard } from '../services/mock-data';
import { MOCK_PLACES } from '../services/mock-data';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
    IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  ],
})
export class HomePage {
  featured: PlaceCard[] = MOCK_PLACES;
  query = '';

  onSearch(ev: Event): void {
    this.query = (ev as CustomEvent).detail.value ?? '';
  }

  get filtered(): PlaceCard[] {
    const q = this.query.trim().toLowerCase();
    return q ? this.featured.filter(p => p.name.toLowerCase().includes(q)) : this.featured;
  }
}