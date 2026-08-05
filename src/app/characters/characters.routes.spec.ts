import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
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
});
