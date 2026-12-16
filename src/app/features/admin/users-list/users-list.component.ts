import { Component, OnInit, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { UserResponseDto } from '../../../shared/models/auth.models';
import { UsersService } from '../services/users.service';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [MatCardModule, MatTableModule, MatProgressSpinnerModule],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
})
export class UsersListComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly notification = inject(NotificationService);

  readonly users = signal<UserResponseDto[]>([]);
  readonly loading = signal(true);
  readonly displayedColumns = ['fullName', 'email', 'role'];

  ngOnInit(): void {
    this.usersService
      .getUsers()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (users) => this.users.set(users),
        error: (error: HttpErrorResponse) => {
          if (error.status === 403) {
            this.notification.error('No tienes permisos para ver usuarios.');
            return;
          }
          if (error.status !== 400 && error.status !== 429) {
            this.notification.error('No se pudo cargar el listado de usuarios.');
          }
        },
      });
  }
}
