import type { Routes } from '@angular/router';
import { CharacterStorage } from './character-storage';
import { CharacterStore } from './character-store';

export const characterRoutes: Routes = [
  {
    path: '',
    providers: [CharacterStorage, CharacterStore],
    children: [
      {
        path: '',
        title: 'Personagens | Rick and Morty Explorer',
        loadComponent: () => import('./character-list/character-list').then(({ CharacterList }) => CharacterList),
      },
      {
        path: 'new',
        title: 'Criar personagem | Rick and Morty Explorer',
        loadComponent: () =>
          import('./character-create/character-create').then(({ CharacterCreate }) => CharacterCreate),
      },
      {
        path: ':id/edit',
        title: 'Editar personagem | Rick and Morty Explorer',
        loadComponent: () => import('./character-edit/character-edit').then(({ CharacterEdit }) => CharacterEdit),
      },
      {
        path: ':id',
        title: 'Detalhes do personagem | Rick and Morty Explorer',
        loadComponent: () =>
          import('./character-detail/character-detail').then(({ CharacterDetail }) => CharacterDetail),
      },
    ],
  },
];
