import { inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import type { CanActivateFn} from '@angular/router';
import { Router } from '@angular/router';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.authStateReady(); // chờ Firebase khôi phục phiên
  return auth.currentUser
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};