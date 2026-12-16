import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  LoginDto,
  MessageResponseDto,
  UserResponseDto,
} from '../../shared/models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly apiUrl = environment.apiUrl;
  private refreshRequest$: Observable<void> | null = null;

  readonly user = signal<UserResponseDto | null>(null);
  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role.name === 'ADMIN');
  readonly currentUser = computed(() => this.user());

  bootstrap(): Observable<void> {
    return this.http.get<UserResponseDto>(`${this.apiUrl}/auth/me`).pipe(
      tap((user) => this.user.set(user)),
      map(() => void 0),
      catchError(() => {
        this.user.set(null);
        return of(void 0);
      }),
    );
  }

  login(credentials: LoginDto): Observable<UserResponseDto> {
    return this.http.post<UserResponseDto>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap((user) => this.user.set(user)),
    );
  }

  refresh(): Observable<void> {
    if (!this.refreshRequest$) {
      this.refreshRequest$ = this.http
        .post<MessageResponseDto>(`${this.apiUrl}/auth/refresh`, null)
        .pipe(
          map(() => void 0),
          catchError((error) => {
            this.clearState();
            return throwError(() => error);
          }),
          finalize(() => {
            this.refreshRequest$ = null;
          }),
          shareReplay(1),
        );
    }
    return this.refreshRequest$;
  }

  logout(): Observable<MessageResponseDto> {
    return this.http.post<MessageResponseDto>(`${this.apiUrl}/auth/logout`, null).pipe(
      tap(() => this.clearState()),
      catchError(() => {
        this.clearState();
        return of({ message: 'Logged out' });
      }),
    );
  }

  me(): Observable<UserResponseDto> {
    return this.http.get<UserResponseDto>(`${this.apiUrl}/auth/me`).pipe(
      tap((user) => this.user.set(user)),
    );
  }

  clearState(): void {
    this.user.set(null);
  }

  navigateAfterLogin(): void {
    void this.router.navigate(['/dashboard']);
  }

  navigateToLogin(): void {
    void this.router.navigate(['/login']);
  }
}
