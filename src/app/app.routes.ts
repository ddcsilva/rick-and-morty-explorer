import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'characters',
  },
  {
    path: 'characters',
    loadChildren: () => import('./characters/characters.routes').then(({ characterRoutes }) => characterRoutes),
  },
  {
    path: '**',
    redirectTo: 'characters',
  },
];
