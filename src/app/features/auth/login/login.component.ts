import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  viewChild,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { AnimationScene, AnimationService } from '../../../core/services/animation.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  PASSWORD_ERROR_MESSAGE,
  passwordStrengthValidator,
} from '../../../shared/validators/password.validators';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements AfterViewInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly animationService = inject(AnimationService);

  readonly canvasRef = viewChild.required<ElementRef<HTMLElement>>('canvasHost');

  private scene: AnimationScene | null = null;
  submitting = false;
  hidePassword = true;

  readonly passwordHint = PASSWORD_ERROR_MESSAGE;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, passwordStrengthValidator()]],
  });

  ngAfterViewInit(): void {
    const host = this.canvasRef().nativeElement;
    this.scene = this.animationService.init(host);
  }

  ngOnDestroy(): void {
    this.scene?.dispose();
    this.scene = null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.authService
      .login(this.form.getRawValue())
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => this.authService.navigateAfterLogin(),
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.notification.error('Credenciales incorrectas.');
            return;
          }
          if (error.status !== 400 && error.status !== 429) {
            this.notification.error('No se pudo iniciar sesión. Inténtalo más tarde.');
          }
        },
      });
  }

  hasError(controlName: 'email' | 'password', errorCode: string): boolean {
    const control = this.form.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }
}
