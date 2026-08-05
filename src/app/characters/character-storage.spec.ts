import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterDraft } from './character';
import { CharacterStorage } from './character-storage';
import { createCharacter } from './character-test-data';

const draft: CharacterDraft = {
  name: 'Birdperson',
  status: 'Alive',
  species: 'Alien',
  gender: 'Male',
  type: '',
};

describe(CharacterStorage, () => {
  let storage: CharacterStorage;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    storage = new CharacterStorage();
  });

  it('returns an empty list when nothing was persisted', () => {
    expect(storage.load()).toEqual([]);
  });

  it('recovers from malformed persisted JSON', () => {
    localStorage.setItem('rick-morty-local-characters', '{broken');

    expect(storage.load()).toEqual([]);
  });

  it('ignores invalid entries while preserving compatible characters', () => {
    const character = createCharacter({ id: 10_001 });
    localStorage.setItem('rick-morty-local-characters', JSON.stringify([character, { id: 'invalid' }]));

    expect(storage.load()).toEqual([character]);
  });

  it('rejects corrupted nested locations and episode entries', () => {
    const character = createCharacter({ id: 10_001 });
    const invalidOrigin = { ...character, id: 10_002, origin: { name: 'Earth' } };
    const invalidEpisodes = { ...character, id: 10_003, episode: ['episode-1', 2] };
    localStorage.setItem('rick-morty-local-characters', JSON.stringify([character, invalidOrigin, invalidEpisodes]));

    expect(storage.load()).toEqual([character]);
  });

  it('removes the legacy remote placeholder without changing the storage contract', () => {
    localStorage.setItem(
      'rick-morty-local-characters',
      JSON.stringify([createCharacter({ id: 10_001, image: 'https://ui-avatars.com/api/?name=Rick' })])
    );

    expect(storage.load()[0].image).toBe('');
  });

  it('derives the next id from existing data when the old counter is missing', () => {
    const created = storage.create(draft, [createCharacter({ id: 10_050 })]);

    expect(created.id).toBe(10_051);
    expect(JSON.parse(localStorage.getItem('rick-morty-local-characters') ?? '[]')[0].id).toBe(10_051);
  });

  it('updates and deletes only existing local characters', () => {
    const character = createCharacter({ id: 10_001 });
    const updated = storage.update(10_001, { ...draft, name: 'Phoenixperson' }, [character]);

    expect(updated?.name).toBe('Phoenixperson');
    expect(storage.delete(10_001, [updated!])).toBe(true);
    expect(storage.load()).toEqual([]);
    expect(storage.delete(99, [])).toBe(false);
  });

  it('reports a useful error when persistence fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() => storage.create(draft, [])).toThrow('Não foi possível salvar o personagem');
  });
});
