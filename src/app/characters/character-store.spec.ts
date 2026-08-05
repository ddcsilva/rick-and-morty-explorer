import { provideHttpClient } from '@angular/common/http';
import type { TestRequest } from '@angular/common/http/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Character, CharacterApiResponse, CharacterDraft } from './character';
import { CharacterStorage } from './character-storage';
import { CharacterStore } from './character-store';
import { createCharacter } from './character-test-data';

const apiUrl = 'https://rickandmortyapi.com/api/character';
const draft: CharacterDraft = {
  name: 'Squanchy',
  status: 'Alive',
  species: 'Alien',
  gender: 'Male',
  type: '',
};

function response(results = [createCharacter()], pages = 2): CharacterApiResponse {
  return {
    info: { count: results.length, pages, next: null, prev: null },
    results,
  };
}

describe(CharacterStore, () => {
  let store: CharacterStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    try {
      http?.verify({ ignoreCancelled: true });
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('loads the first API page reactively', async () => {
    setup();
    flushList(response());
    await settle();

    expect(store.apiCharacters()[0].name).toBe('Rick Sanchez');
    expect(store.totalPages()).toBe(2);
    expect(store.hasNextPage()).toBe(true);
  });

  it('moves between available pages', async () => {
    setup();
    flushList(response());
    await settle();

    expect(store.nextPage()).toBe(true);
    expect(store.currentPage()).toBe(2);
    TestBed.tick();
    flushList(response([], 2), 2);
    await settle();
    expect(store.nextPage()).toBe(false);
    expect(store.previousPage()).toBe(true);
    TestBed.tick();
    flushList(response(), 1);
  });

  it('debounces searches and resets pagination', async () => {
    vi.useFakeTimers();
    setup();
    flushList(response());
    await settle();
    store.nextPage();
    TestBed.tick();
    flushList(response([], 2), 2);
    await settle();

    store.setSearchTerm('Morty');
    TestBed.tick();
    expect(store.currentPage()).toBe(1);
    expect(store.loading()).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();

    flushList(response([createCharacter({ id: 2, name: 'Morty Smith' })], 1), 1, 'Morty');
    await settle();
    expect(store.apiCharacters()[0].name).toBe('Morty Smith');
  });

  it('treats a search 404 as an empty result', async () => {
    vi.useFakeTimers();
    setup();
    flushList(response());
    await settle();
    store.setSearchTerm('missing');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    expectList(1, 'missing').flush(null, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(store.error()).toBeNull();
    expect(store.apiCharacters()).toEqual([]);
  });

  it('keeps local characters visible when the API fails', async () => {
    const localCharacter = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    setup([localCharacter]);
    expectList().flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expectList().flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(store.error()).toContain('API');
    expect(store.filteredLocalCharacters()).toEqual([localCharacter]);
  });

  it('retries a transient list failure once before showing an error', async () => {
    setup();
    expectList().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();
    expectList().flush(response());
    await settle();

    expect(store.error()).toBeNull();
    expect(store.apiCharacters()[0].name).toBe('Rick Sanchez');
  });

  it('filters local characters immediately', () => {
    setup([
      createCharacter({ id: 10_001, name: 'Local Rick', image: '' }),
      createCharacter({ id: 10_002, name: 'Local Morty', image: '' }),
    ]);
    flushList(response());

    store.setSearchTerm('morty');

    expect(store.filteredLocalCharacters().map(character => character.name)).toEqual(['Local Morty']);
  });

  it('creates, updates and deletes a local character', () => {
    setup();
    flushList(response());

    const created = store.createCharacter(draft);
    const updated = store.updateCharacter(created.id, { ...draft, name: 'Updated Squanchy' });

    expect(store.findLocal(created.id)?.name).toBe('Updated Squanchy');
    expect(updated.name).toBe('Updated Squanchy');
    expect(store.deleteCharacter(created.id)).toBe(true);
    expect(store.findLocal(created.id)).toBeNull();
  });

  it('loads an API character selected by id', async () => {
    setup();
    flushList(response());
    store.selectCharacter(42);
    TestBed.tick();
    http.expectOne(`${apiUrl}/42`).flush(createCharacter({ id: 42, name: 'Beth Smith' }));
    await settle();

    expect(store.selectedCharacter()?.name).toBe('Beth Smith');
    expect(store.selectedIsLocal()).toBe(false);
  });

  it('selects a local character without requesting the API detail', () => {
    setup();
    flushList(response());
    const character = store.createCharacter(draft);

    store.selectCharacter(character.id);
    TestBed.tick();

    expect(store.selectedCharacter()).toEqual(character);
    expect(store.selectedIsLocal()).toBe(true);
    http.expectNone(`${apiUrl}/${character.id}`);
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects invalid detail id %s without an HTTP request', invalidId => {
    setup();
    flushList(response());

    store.selectCharacter(invalidId);
    TestBed.tick();

    expect(store.selectedCharacter()).toBeNull();
    expect(store.selectedLoading()).toBe(false);
    http.expectNone(request => request.url.startsWith(`${apiUrl}/`));
  });

  function setup(localCharacters: readonly Character[] = []): void {
    localStorage.setItem('rick-morty-local-characters', JSON.stringify(localCharacters));
    TestBed.configureTestingModule({
      providers: [CharacterStorage, CharacterStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(CharacterStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  }

  function expectList(page = 1, name?: string): TestRequest {
    return http.expectOne(request => {
      return (
        request.url === apiUrl &&
        request.params.get('page') === String(page) &&
        request.params.get('name') === (name ?? null)
      );
    });
  }

  function flushList(body: CharacterApiResponse, page = 1, name?: string): void {
    expectList(page, name).flush(body);
  }

  async function settle(): Promise<void> {
    await Promise.resolve();
    TestBed.tick();
    await Promise.resolve();
  }
});
