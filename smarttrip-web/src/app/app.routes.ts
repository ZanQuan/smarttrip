import { latestTripGuard } from '../app/guards/latest-trip.guard';
import type { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'share/:tripId', loadComponent: () => import('./share/share.page').then((m) => m.SharePage) },
  { path: 'map', canActivate: [latestTripGuard('map')], children: [] },
  { path: 'budget', canActivate: [latestTripGuard('budget')], children: [] },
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
    path: 'trips/:tripId/budget',
    canActivate: [authGuard],
    loadComponent: () => import('./budget/budget.page').then((m) => m.BudgetPage),
  },
    {
    path: 'trips/:tripId/map',
    canActivate: [authGuard],
    loadComponent: () => import('./trip-map/trip-map.page').then((m) => m.TripMapPage),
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
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password.page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];