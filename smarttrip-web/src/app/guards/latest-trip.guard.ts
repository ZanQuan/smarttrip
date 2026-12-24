import { inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Router, type CanActivateFn } from '@angular/router';

import { TripService } from '../services/trip.service';

export const latestTripGuard = (page: 'map' | 'budget'): CanActivateFn => async () => {
  const auth = inject(Auth);
  const trips = inject(TripService);
  const router = inject(Router);

  await auth.authStateReady();
  if (!auth.currentUser) return router.parseUrl('/login');

  const [trip] = await trips.listMine();
  return router.parseUrl(trip ? `/trips/${trip.tripId}/${page}` : '/planner');
};
