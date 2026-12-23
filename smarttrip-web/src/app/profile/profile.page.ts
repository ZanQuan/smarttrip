import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonList, IonItem, IonLabel, IonSpinner,
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  styleUrls: ['profile.page.scss'],
  imports: [
    AsyncPipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
    IonButton, IonList, IonItem, IonLabel, IonSpinner,
  ],
})
export class ProfilePage {
  private auth = inject(AuthService);
  private router = inject(Router);

  user$ = this.auth.user$;
  loggingOut = signal(false);

  initial(name: string | null, email: string | null): string {
    return (name?.trim() || email?.trim() || '?').charAt(0).toUpperCase();
  }

  async logout(): Promise<void> {
    this.loggingOut.set(true);
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/login');
    } finally {
      this.loggingOut.set(false);
    }
  }
}