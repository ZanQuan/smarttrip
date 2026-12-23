import type { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'places',
    canActivate: [authGuard],
    loadComponent: () => import('./places/places.page').then((m) => m.PlacesPage),
  },
  {
    path: 'places/:placeId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./place-detail/place-detail.page').then((m) => m.PlaceDetailPage),
  },
  {
    path: 'planner',
    canActivate: [authGuard],
    loadComponent: () => import('./planner/planner.page').then((m) => m.PlannerPage),
  },
  {
    path: 'trips',
    canActivate: [authGuard],
    loadComponent: () => import('./trips/trips.page').then((m) => m.TripsPage),
  },
  {
    path: 'trips/:tripId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./trip-detail/trip-detail.page').then((m) => m.TripDetailPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./profile/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];