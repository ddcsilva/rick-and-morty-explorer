import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { CharacterCreate } from './character-create/character-create';
import { CharacterDetail } from './character-detail/character-detail';
import { CharacterEdit } from './character-edit/character-edit';
import { CharacterList } from './character-list/character-list';
import { characterRoutes } from './characters.routes';

describe('application routes', () => {
  it('redirects unknown URLs to the character list', () => {
    expect(routes.at(-1)).toEqual(expect.objectContaining({ path: '**', redirectTo: 'characters' }));
  });

  it('defines page titles and keeps static routes before the id route', () => {
    const children = characterRoutes[0].children ?? [];

    expect(children.map(route => route.path)).toEqual(['', 'new', ':id/edit', ':id']);
    expect(children.every(route => typeof route.title === 'string')).toBe(true);
  });

  it('loads every feature page through its configured lazy boundary', async () => {
    const children = characterRoutes[0].children ?? [];
    const loadedComponents = await Promise.all(
      children.map(async route => {
        if (typeof route.loadComponent !== 'function') {
          throw new Error(`A rota ${route.path} não possui um componente lazy.`);
        }

        return (await route.loadComponent()) as { readonly name: string };
      })
    );

    expect(loadedComponents).toEqual([CharacterList, CharacterCreate, CharacterEdit, CharacterDetail]);
  });
});
