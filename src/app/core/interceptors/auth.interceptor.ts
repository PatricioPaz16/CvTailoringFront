import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

const AUTH_PUBLIC_PATHS = ['/auth/login', '/auth/refresh'] as const;

function isApiRequest(url: string): boolean {
  return url.startsWith(environment.apiUrl);
}

function isAuthPublicRequest(url: string): boolean {
  return AUTH_PUBLIC_PATHS.some((path) => url.includes(path));
}

function extractValidationMessage(error: HttpErrorResponse): string {
  const body = error.error;

  if (Array.isArray(body?.message)) {
    return body.message.join('. ');
  }

  if (typeof body?.message === 'string') {
    return body.message;
  }

  return 'Datos inválidos. Revisa los campos e inténtalo de nuevo.';
}

function extractRateLimitMessage(error: HttpErrorResponse): string {
  const body = error.error;

  if (typeof body?.message === 'string') {
    return body.message;
  }

  return 'Demasiados intentos. Espera un momento o contacta con soporte.';
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const notification = inject(NotificationService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!isApiRequest(req.url)) {
        return throwError(() => error);
      }

      if (error.status === 401 && !isAuthPublicRequest(req.url)) {
        return authService.refresh().pipe(
          switchMap(() => next(req)),
          catchError(() => {
            authService.clearState();
            void router.navigate(['/login']);
            return throwError(() => error);
          }),
        );
      }

      if (error.status === 429) {
        notification.warning(extractRateLimitMessage(error));
        return throwError(() => error);
      }

      if (error.status === 400) {
        notification.error(extractValidationMessage(error));
        return throwError(() => error);
      }

      return throwError(() => error);
    }),
  );
};
