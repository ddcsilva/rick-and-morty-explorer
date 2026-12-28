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
    expect(store.apiCharacters()).toEqual([]);
    expect(store.totalPages()).toBe(0);
    flushList(response());
    await settle();

    expect(store.apiCharacters()[0].name).toBe('Rick Sanchez');
    expect(store.totalPages()).toBe(2);
    expect(store.hasNextPage()).toBe(true);
  });

  it('does not request the collection until a list consumer activates it', async () => {
    setup([], false);
    http.expectNone(apiUrl);

    store.activateList();
    TestBed.tick();
    flushList(response());
    await settle();

    expect(store.apiCharacters()[0].name).toBe('Rick Sanchez');
  });

  it('discards an in-flight collection response while the list is inactive and resumes its query', async () => {
    setup();
    const pendingRequest = expectList();

    store.deactivateList();
    TestBed.tick();
    expect(pendingRequest.cancelled).toBe(true);
    await settle();

    expect(store.apiCharacters()).toEqual([]);

    store.activateList();
    TestBed.tick();
    flushList(response([createCharacter({ name: 'Fresh result' })]));
    await settle();
    expect(store.apiCharacters()[0].name).toBe('Fresh result');
  });

  it('moves between available pages', async () => {
    setup();
    flushList(response());
    await settle();

    expect(store.previousPage()).toBe(false);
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
    expect(store.currentPage()).toBe(2);
    expect(store.loading()).toBe(true);
    http.expectNone(request => request.url === apiUrl && request.params.get('page') === '1');
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();

    expect(store.currentPage()).toBe(1);
    flushList(response([createCharacter({ id: 2, name: 'Morty Smith' })], 1), 1, 'Morty');
    await settle();
    expect(store.apiCharacters()[0].name).toBe('Morty Smith');
  });

  it('cancels an obsolete search so a late response cannot replace the latest result', async () => {
    vi.useFakeTimers();
    setup();
    flushList(response());
    await settle();

    store.setSearchTerm('Smi');
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    const obsoleteRequest = expectList(1, 'Smi');

    store.setSearchTerm('Smith');
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();

    expect(obsoleteRequest.cancelled).toBe(true);
    flushList(response([createCharacter({ id: 2, name: 'Morty Smith' })], 1), 1, 'Smith');
    await settle();

    expect(store.searchTerm()).toBe('Smith');
    expect(store.apiCharacters().map(character => character.name)).toEqual(['Morty Smith']);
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

  it('reports the API rate limit without retrying automatically', async () => {
    setup();
    expectList().flush(null, { status: 429, statusText: 'Too Many Requests' });
    await settle();
    expect(store.error()).toContain('Limite de consultas');
  });

  it('cancels the last detail request when leaving the route', () => {
    setup([], false);
    store.selectCharacter(1);
    TestBed.tick();
    const pending = http.expectOne(apiUrl + '/1');
    store.selectCharacter(null);
    TestBed.tick();
    expect(pending.cancelled).toBe(true);
    expect(store.selectedCharacter()).toBeNull();
  });

  it('reports an unexpected 404 for the unfiltered collection', async () => {
    setup();
    expectList().flush(null, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(store.error()).toContain('API');
  });

  it.each([
    {},
    { info: { pages: '1' }, results: [] },
    { info: { pages: -1 }, results: [] },
    { info: { pages: 1 }, results: null },
    { info: { pages: 1 }, results: [{ id: 1 }] },
  ])('handles invalid page data without rendering broken cards (%j)', async body => {
    setup();
    const request = expectList();
    expect(request.request.timeout).toBe(15_000);
    request.flush(body);
    await settle();
    expect(store.apiCharacters()).toEqual([]);
    expect(store.error()).toContain('API');
  });

  it('reports malformed details instead of leaving the loading state active', async () => {
    setup([], false);
    store.selectCharacter(4);
    TestBed.tick();
    const request = http.expectOne(apiUrl + '/4');
    expect(request.request.timeout).toBe(15_000);
    request.flush({ id: 4 });
    await settle();
    expect(store.selectedCharacter()).toBeNull();
    expect(store.selectedLoading()).toBe(false);
    expect(store.selectedError()).toContain('Não foi possível');
  });

  it('keeps local characters visible when the API fails', async () => {
    const localCharacter = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    setup([localCharacter]);
    expectList().flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(store.error()).toContain('API');
    expect(store.filteredLocalCharacters()).toEqual([localCharacter]);
  });

  it('shows a list failure immediately and recovers only when the user retries', async () => {
    setup();
    expectList().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();

    expect(store.error()).toBe('Não foi possível carregar os personagens da API.');

    store.retryList();
    TestBed.tick();
    flushList(response([createCharacter({ id: 3, name: 'Summer Smith' })]));
    await settle();

    expect(store.error()).toBeNull();
    expect(store.apiCharacters()[0].name).toBe('Summer Smith');
  });

  it('reaches the fourth page and retries the exact page after a transient failure', async () => {
    setup();
    flushList(response([createCharacter({ id: 1 })], 4));
    await settle();

    for (const page of [2, 3] as const) {
      expect(store.nextPage()).toBe(true);
      TestBed.tick();
      flushList(response([createCharacter({ id: page })], 4), page);
      await settle();
    }

    expect(store.nextPage()).toBe(true);
    TestBed.tick();
    expectList(4).flush(null, { status: 502, statusText: 'Bad Gateway' });
    await settle();
    expect(store.error()).toContain('API');

    store.retryList();
    TestBed.tick();
    expectList(4).flush(response([createCharacter({ id: 4, name: 'Page Four' })], 4));
    await settle();

    expect(store.currentPage()).toBe(4);
    expect(store.apiCharacters()[0].name).toBe('Page Four');
    expect(store.hasNextPage()).toBe(false);
    expect(store.nextPage()).toBe(false);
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

  it('does not restart an unchanged search and clears an already empty search safely', () => {
    setup();
    flushList(response());

    store.clearSearch();
    store.setSearchTerm('');

    expect(store.searchTerm()).toBe('');
    expect(store.currentPage()).toBe(1);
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

  it('preserves unrelated locals during updates and rejects stale mutations', () => {
    const first = createCharacter({ id: 10_001, name: 'First local', image: '' });
    const second = createCharacter({ id: 10_002, name: 'Second local', image: '' });
    setup([first, second]);
    flushList(response());

    const updated = store.updateCharacter(first.id, { ...draft, name: 'Updated first' });

    expect(updated.name).toBe('Updated first');
    expect(store.findLocal(second.id)).toEqual(second);
    expect(() => store.updateCharacter(99_999, draft)).toThrow('Personagem local não encontrado.');
    expect(store.deleteCharacter(99_999)).toBe(false);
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

  it('cancels an obsolete detail request when another character is selected', async () => {
    setup();
    flushList(response());
    store.selectCharacter(42);
    TestBed.tick();
    const obsoleteRequest = http.expectOne(`${apiUrl}/42`);

    store.selectCharacter(43);
    TestBed.tick();

    expect(obsoleteRequest.cancelled).toBe(true);
    http.expectOne(`${apiUrl}/43`).flush(createCharacter({ id: 43, name: 'Current Character' }));
    await settle();
    expect(store.selectedCharacter()?.name).toBe('Current Character');
  });

  it.each([
    [404, 'Not Found', 'Personagem não encontrado.'],
    [
      429,
      'Too Many Requests',
      'Limite de consultas da API atingido. Aguarde alguns minutos antes de tentar novamente.',
    ],
    [500, 'Server Error', 'Não foi possível carregar este personagem.'],
  ] as const)('maps a %s detail failure and reloads it on demand', async (status, statusText, message) => {
    setup();
    flushList(response());
    store.selectCharacter(42);
    TestBed.tick();

    expect(store.selectedLoading()).toBe(true);
    http.expectOne(`${apiUrl}/42`).flush(null, { status, statusText });
    await settle();
    expect(store.selectedError()).toBe(message);

    store.retrySelected();
    TestBed.tick();
    http.expectOne(`${apiUrl}/42`).flush(createCharacter({ id: 42, name: 'Recovered Character' }));
    await settle();

    expect(store.selectedError()).toBeNull();
    expect(store.selectedCharacter()?.name).toBe('Recovered Character');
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

  it('clears a selected local character before deletion can trigger an API detail request', () => {
    const character = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    setup([character]);
    flushList(response());
    store.selectCharacter(character.id);
    TestBed.tick();

    expect(store.deleteCharacter(character.id)).toBe(true);
    TestBed.tick();

    expect(store.selectedCharacter()).toBeNull();
    expect(store.selectedIsLocal()).toBe(false);
    http.expectNone(`${apiUrl}/${character.id}`);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid detail id %s without an HTTP request',
    invalidId => {
      setup();
      flushList(response());

      store.selectCharacter(invalidId);
      TestBed.tick();

      expect(store.selectedCharacter()).toBeNull();
      expect(store.selectedLoading()).toBe(false);
      http.expectNone(request => request.url.startsWith(`${apiUrl}/`));
    }
  );

  function setup(localCharacters: readonly Character[] = [], activateList = true): void {
    localStorage.setItem('rick-morty-local-characters', JSON.stringify(localCharacters));
    TestBed.configureTestingModule({
      providers: [CharacterStorage, CharacterStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(CharacterStore);
    http = TestBed.inject(HttpTestingController);
    if (activateList) {
      store.activateList();
    }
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
