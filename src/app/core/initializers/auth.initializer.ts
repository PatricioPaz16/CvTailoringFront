import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../services/auth.service';

export function authInitializer(): () => Promise<void> {
  const authService = inject(AuthService);
  return () => firstValueFrom(authService.bootstrap());
}
