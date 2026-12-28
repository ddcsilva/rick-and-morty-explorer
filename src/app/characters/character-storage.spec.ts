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
    vi.restoreAllMocks();
    localStorage.clear();
    storage = new CharacterStorage();
  });

  it('returns an empty list when nothing was persisted', () => {
    expect(storage.load()).toEqual([]);
  });

  it('recovers from malformed persisted JSON', () => {
    localStorage.setItem('rick-morty-local-characters', '{broken');

    expect(storage.load()).toEqual([]);
  });

  it('rejects a valid JSON value that is not a character collection', () => {
    localStorage.setItem('rick-morty-local-characters', JSON.stringify({ id: 10_001 }));

    expect(storage.load()).toEqual([]);
  });

  it('ignores invalid entries while preserving compatible characters', () => {
    const character = createCharacter({ id: 10_001, image: '' });
    localStorage.setItem('rick-morty-local-characters', JSON.stringify([character, { id: 'invalid' }]));

    expect(storage.load()).toEqual([character]);
  });

  it('rejects corrupted nested locations and episode entries', () => {
    const character = createCharacter({ id: 10_001, image: '' });
    const invalidOrigin = { ...character, id: 10_002, origin: { name: 'Earth' } };
    const invalidEpisodes = { ...character, id: 10_003, episode: ['episode-1', 2] };
    localStorage.setItem('rick-morty-local-characters', JSON.stringify([character, invalidOrigin, invalidEpisodes]));

    expect(storage.load()).toEqual([character]);
  });

  it.each([
    ['null entry', null],
    ['primitive entry', 42],
    ['non-integer id', createCharacter({ id: 10_001.5 })],
    ['non-positive id', createCharacter({ id: 0 })],
    ['missing name', { ...createCharacter(), name: null }],
    ['missing species', { ...createCharacter(), species: null }],
    ['missing type', { ...createCharacter(), type: null }],
    ['missing image', { ...createCharacter(), image: null }],
    ['missing URL', { ...createCharacter(), url: null }],
    ['missing creation date', { ...createCharacter(), created: null }],
    ['unsupported status', { ...createCharacter(), status: 'Sleeping' }],
    ['unsupported gender', { ...createCharacter(), gender: 'Other' }],
    ['non-array episodes', { ...createCharacter(), episode: null }],
    ['non-string episode', { ...createCharacter(), episode: ['episode-1', 2] }],
    ['null origin', { ...createCharacter(), origin: null }],
    ['primitive origin', { ...createCharacter(), origin: 'Earth' }],
    ['origin without name', { ...createCharacter(), origin: { name: null, url: '' } }],
    ['origin without URL', { ...createCharacter(), origin: { name: 'Earth', url: null } }],
    ['null location', { ...createCharacter(), location: null }],
    ['location without name', { ...createCharacter(), location: { name: null, url: '' } }],
    ['location without URL', { ...createCharacter(), location: { name: 'Earth', url: null } }],
  ])('discards a character with a corrupted %s', (_case, invalidCharacter) => {
    localStorage.setItem('rick-morty-local-characters', JSON.stringify([invalidCharacter]));

    expect(storage.load()).toEqual([]);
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

  it('uses the persisted counter when it is ahead of the stored characters', () => {
    localStorage.setItem('rick-morty-character-counter', '10500');

    const created = storage.create(draft, [createCharacter({ id: 10_050 })]);

    expect(created.id).toBe(10_501);
  });

  it('still saves a character if updating the legacy counter fails', () => {
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'rick-morty-character-counter') {
        throw new DOMException('Counter blocked', 'SecurityError');
      }
      originalSetItem.call(this, key, value);
    });

    const created = storage.create(draft, []);

    expect(created.id).toBe(10_001);
    expect(storage.load()).toEqual([created]);
  });

  it('updates and deletes only existing local characters', () => {
    const character = createCharacter({ id: 10_001, image: 'https://ui-avatars.com/api/?name=Rick' });
    const untouched = createCharacter({ id: 10_002, name: 'Morty Smith', image: '' });
    const updated = storage.update(10_001, { ...draft, name: 'Phoenixperson' }, [character, untouched]);

    expect(updated?.name).toBe('Phoenixperson');
    expect(updated?.image).toBe('');
    expect(storage.load().find(item => item.id === untouched.id)).toEqual(untouched);
    expect(storage.update(99, draft, [character])).toBeNull();
    expect(storage.delete(10_001, [updated!, untouched])).toBe(true);
    expect(storage.load()).toEqual([untouched]);
    expect(storage.delete(99, [])).toBe(false);
  });

  it('keeps the first valid local record per id and prevents collisions with API routes', () => {
    const first = createCharacter({ id: 10_001, name: 'First', image: 'https://example.org/avatar' });
    localStorage.setItem(
      'rick-morty-local-characters',
      JSON.stringify([
        createCharacter(),
        first,
        { ...first, name: 'Duplicate' },
        { ...first, id: Number.MAX_SAFE_INTEGER + 1 },
      ])
    );
    expect(storage.load()).toEqual([{ ...first, image: '' }]);
  });

  it('rejects stale changes without overwriting what another tab saved', () => {
    const first = storage.create(draft, []);
    const secondTab = new CharacterStorage();
    const stale = secondTab.load();
    storage.update(first.id, { ...draft, name: 'New name' }, [first]);

    expect(() => secondTab.delete(first.id, stale)).toThrow('outra aba');
    expect(() => secondTab.create(draft, stale)).toThrow('outra aba');
    const refreshed = secondTab.load();
    expect(refreshed[0].name).toBe('New name');
    expect(secondTab.delete(first.id, refreshed)).toBe(true);
  });

  it('ignores a corrupt counter but never generates unsafe or duplicate ids', () => {
    localStorage.setItem('rick-morty-character-counter', String(Number.MAX_SAFE_INTEGER));
    expect(storage.create(draft, []).id).toBe(10_001);
    expect(() => storage.create(draft, [createCharacter({ id: Number.MAX_SAFE_INTEGER })])).toThrow('identificador');
  });

  it('reports when local storage is unavailable', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockReturnValue(null as unknown as Storage);

    expect(() => storage.create(draft, [])).toThrow('O armazenamento local não está disponível');
  });

  it('recovers when browser privacy settings block access to local storage', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(storage.load()).toEqual([]);
  });

  it('reports a useful error when persistence fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() => storage.create(draft, [])).toThrow('Não foi possível salvar o personagem');
  });
});
