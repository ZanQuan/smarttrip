import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.authStateReady(); // chờ Firebase khôi phục phiên
  return auth.currentUser
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};