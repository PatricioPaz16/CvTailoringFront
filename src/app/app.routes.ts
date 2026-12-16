import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/studio/studio-page/studio-page.component').then(
        (m) => m.StudioPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
