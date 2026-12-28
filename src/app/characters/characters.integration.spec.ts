import { provideHttpClient } from '@angular/common/http';
import type { TestRequest } from '@angular/common/http/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Title } from '@angular/platform-browser';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app.routes';
import type { CharacterApiResponse } from './character';
import { CharacterCreate } from './character-create/character-create';
import { CharacterDetail } from './character-detail/character-detail';
import { CharacterEdit } from './character-edit/character-edit';
import { CharacterList } from './character-list/character-list';
import { createCharacter } from './character-test-data';

const apiUrl = 'https://rickandmortyapi.com/api/character';
const storageKey = 'rick-morty-local-characters';

function response(results = [createCharacter()], pages = 1): CharacterApiResponse {
  return {
    info: { count: results.length, pages, next: null, prev: null },
    results,
  };
}

describe('characters integration', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let originalScrollIntoView: typeof HTMLElement.prototype.scrollIntoView | undefined;
  let originalOffsetWidth: PropertyDescriptor | undefined;

  beforeEach(async () => {
    localStorage.clear();
    originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 1 });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes, withComponentInputBinding())],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalScrollIntoView) {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
    if (originalOffsetWidth) {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
    }
    http.verify({ ignoreCancelled: true });
  });

  it('redirects to the list, resolves the route title and loads API data', async () => {
    const page = await harness.navigateByUrl('/', CharacterList);
    TestBed.tick();
    flushList(response([createCharacter({ name: 'Loaded through the route' })]));
    await settle();

    expect(page).toBeInstanceOf(CharacterList);
    expect(TestBed.inject(Router).url).toBe('/characters');
    expect(TestBed.inject(Title).getTitle()).toBe('Personagens | Rick and Morty Explorer');
    expect(harness.routeNativeElement?.textContent).toContain('Loaded through the route');
  });

  it('searches for Smi as a single-page result without entering an error state', async () => {
    vi.useFakeTimers();
    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    flushList(response([createCharacter({ name: 'Initial result' })]));
    await settle();

    const searchInput = requiredElement<HTMLInputElement>('input[type="text"]');
    searchInput.value = 'Smi';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    flushList(response([createCharacter({ id: 2, name: 'Morty Smith' })]), 1, 'Smi');
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Morty Smith');
    expect(harness.routeNativeElement?.textContent).toContain('Página 1 de 1');
    expect(harness.routeNativeElement?.textContent).not.toContain('Não foi possível acessar a API');
    expect(paginationButton('Próxima').disabled).toBe(true);
  });

  it('hides stale retry actions while the cleared search is being debounced', async () => {
    vi.useFakeTimers();
    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    flushList(response());
    await settle();
    const input = requiredElement<HTMLInputElement>('input[type="text"]');
    input.value = 'no matches';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    expectList(1, 'no matches').flush(null, { status: 404, statusText: 'Not Found' });
    await settle();
    requiredElement<HTMLButtonElement>('[aria-label="Limpar busca"]').click();
    await settle();
    expect(buttonOrLink('Tentar novamente')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('[role="status"]')).toBeTruthy();
    await vi.advanceTimersByTimeAsync(300);
    TestBed.tick();
    flushList(response());
    await settle();
    expect(harness.routeNativeElement?.textContent).toContain('Rick Sanchez');
  });

  it('advances the unfiltered collection through page four', async () => {
    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    flushList(response([createCharacter({ name: 'Initial result' })], 4));
    await settle();

    for (const page of [2, 3, 4] as const) {
      paginationButton('Próxima').click();
      TestBed.tick();
      flushList(response([createCharacter({ id: page, name: `Character page ${page}` })], 4), page);
      await settle();
    }

    expect(harness.routeNativeElement?.textContent).toContain('Character page 4');
    expect(harness.routeNativeElement?.textContent).toContain('Página 4 de 4');
    expect(paginationButton('Próxima').disabled).toBe(true);
  });

  it('preserves the current page while visiting another character page', async () => {
    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    flushList(response([createCharacter({ name: 'First page' })], 2));
    await settle();
    paginationButton('Próxima').click();
    TestBed.tick();
    flushList(response([createCharacter({ id: 2, name: 'Second page' })], 2), 2);
    await settle();

    await harness.navigateByUrl('/characters/new', CharacterCreate);
    await settle();
    http.expectNone(apiUrl);

    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    flushList(response([createCharacter({ id: 2, name: 'Second page restored' })], 2), 2);
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Second page restored');
    expect(harness.routeNativeElement?.textContent).toContain('Página 2 de 2');
  });

  it('rejects a non-numeric route id without requesting an API detail', async () => {
    await harness.navigateByUrl('/characters/not-a-number', CharacterDetail);
    TestBed.tick();
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('O identificador informado é inválido.');
    http.expectNone(apiUrl);
    http.expectNone(request => request.url.startsWith(`${apiUrl}/`));
  });

  it('keeps persisted characters visible during an API failure and recovers from the page retry action', async () => {
    const localCharacter = createCharacter({ id: 10_001, name: 'Available offline', image: '' });
    localStorage.setItem(storageKey, JSON.stringify([localCharacter]));
    await harness.navigateByUrl('/characters', CharacterList);
    TestBed.tick();
    expectList().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Available offline');
    expect(harness.routeNativeElement?.textContent).toContain('Não foi possível acessar a API');

    requiredElement<HTMLButtonElement>('.character-list__state-action').click();
    TestBed.tick();
    flushList(response([createCharacter({ name: 'Recovered API result' })]));
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Recovered API result');
    expect(harness.routeNativeElement?.textContent).not.toContain('Não foi possível acessar a API');
  });

  it('reloads a failed API detail from the page retry action', async () => {
    await harness.navigateByUrl('/characters/42', CharacterDetail);
    TestBed.tick();
    http.expectOne(`${apiUrl}/42`).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Não foi possível carregar este personagem.');
    requiredElement<HTMLButtonElement>('.character-detail__error button').click();
    TestBed.tick();
    http.expectOne(`${apiUrl}/42`).flush(createCharacter({ id: 42, name: 'Recovered detail' }));
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Recovered detail');
    expect(harness.routeNativeElement?.textContent).not.toContain('Não foi possível carregar este personagem.');
  });

  it('renders API characters as read-only', async () => {
    await harness.navigateByUrl('/characters/42', CharacterDetail);
    TestBed.tick();
    http.expectOne(`${apiUrl}/42`).flush(createCharacter({ id: 42, name: 'Remote Rick', type: 'Clone' }));
    await settle();

    requiredElement<HTMLImageElement>('.character-detail__image').dispatchEvent(new Event('error'));
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Personagem da API · somente leitura');
    expect(harness.routeNativeElement?.textContent).toContain('Clone');
    expect(requiredElement<HTMLElement>('.character-detail__image-fallback').textContent?.trim()).toBe('RR');
    expect(buttonOrLink('Editar')).toBeNull();
    expect(buttonOrLink('Excluir')).toBeNull();
  });

  it('renders persisted local characters without an API detail request and exposes edit permissions', async () => {
    const localCharacter = createCharacter({ id: 10_001, name: 'Local Summer', image: '' });
    localStorage.setItem(storageKey, JSON.stringify([localCharacter]));
    await harness.navigateByUrl('/characters/10001', CharacterDetail);
    TestBed.tick();
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Criado localmente');
    expect(buttonOrLink('Editar')).not.toBeNull();
    expect(buttonOrLink('Excluir')).not.toBeNull();
    http.expectNone(`${apiUrl}/10001`);
  });

  it('creates and edits a persisted character through the real routed forms', async () => {
    await harness.navigateByUrl('/characters/new', CharacterCreate);
    TestBed.tick();
    await settle();
    http.expectNone(apiUrl);
    let routeLoader = TestbedHarnessEnvironment.loader(harness.fixture);
    let inputs = await routeLoader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue('  Integration Summer  ');
    await inputs[1].setValue('  Human  ');

    const createButton = await routeLoader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await createButton.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/characters/10001'));

    let persistedCharacters = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as { name: string }[];
    expect(persistedCharacters.map(character => character.name)).toEqual(['Integration Summer']);
    expect(
      await TestbedHarnessEnvironment.documentRootLoader(harness.fixture).getHarness(MatSnackBarHarness)
    ).toBeTruthy();

    await harness.navigateByUrl('/characters/10001/edit', CharacterEdit);
    await settle();
    routeLoader = TestbedHarnessEnvironment.loader(harness.fixture);
    inputs = await routeLoader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue('Edited Summer');

    const saveButton = await routeLoader.getHarness(MatButtonHarness.with({ text: 'Salvar alterações' }));
    await saveButton.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/characters/10001'));

    persistedCharacters = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as { name: string }[];
    expect(persistedCharacters.map(character => character.name)).toEqual(['Edited Summer']);
    const snackBar = await TestbedHarnessEnvironment.documentRootLoader(harness.fixture).getHarness(MatSnackBarHarness);
    expect(await snackBar.getMessage()).toBe('“Edited Summer” foi atualizado.');
    http.expectNone(`${apiUrl}/10001`);
  });

  it('cancels and confirms deletion through the real Material dialog, restoring focus and navigating', async () => {
    const localCharacter = createCharacter({ id: 10_001, name: 'Local Summer', image: '' });
    localStorage.setItem(storageKey, JSON.stringify([localCharacter]));
    await harness.navigateByUrl('/characters/10001', CharacterDetail);
    TestBed.tick();
    await settle();

    const routeLoader = TestbedHarnessEnvironment.loader(harness.fixture);
    const documentLoader = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
    const deleteButton = await routeLoader.getHarness(
      MatButtonHarness.with({ selector: '.character-detail__delete-button' })
    );

    await deleteButton.focus();
    await deleteButton.click();
    const cancelButton = await documentLoader.getHarness(MatButtonHarness.with({ text: 'Cancelar' }));
    await vi.waitFor(async () => expect(await cancelButton.isFocused()).toBe(true));
    await cancelButton.click();

    await vi.waitFor(async () => expect(await deleteButton.isFocused()).toBe(true));
    expect(JSON.parse(localStorage.getItem(storageKey) ?? '[]')).toEqual([localCharacter]);
    expect(TestBed.inject(Router).url).toBe('/characters/10001');

    await deleteButton.click();
    const confirmButton = document.querySelector<HTMLButtonElement>('.delete-dialog__action.app-button--danger');
    if (!confirmButton) {
      throw new Error('Expected the destructive confirmation action.');
    }
    confirmButton.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/characters'));
    TestBed.tick();
    flushList(response());
    await settle();

    const snackBar = await documentLoader.getHarness(MatSnackBarHarness);
    expect(await snackBar.getMessage()).toBe('“Local Summer” foi excluído.');
    expect(JSON.parse(localStorage.getItem(storageKey) ?? '[]')).toEqual([]);
    expect(TestBed.inject(Router).url).toBe('/characters');
  });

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
    if (vi.isFakeTimers()) {
      await propagatePendingState();
      return;
    }

    TestBed.tick();
    await harness.fixture.whenStable();
  }

  async function propagatePendingState(): Promise<void> {
    // Fake timers keep the debounce clock frozen, so propagate reactive work without awaiting global stability.
    TestBed.tick();
    await Promise.resolve();
    TestBed.tick();
  }

  function requiredElement<T extends HTMLElement>(selector: string): T {
    const element = harness.routeNativeElement?.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Expected element matching ${selector}.`);
    }
    return element;
  }

  function paginationButton(label: string): HTMLButtonElement {
    const button = [...(harness.routeNativeElement?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(
      candidate => candidate.textContent?.includes(label)
    );
    if (!button) {
      throw new Error(`Expected pagination button ${label}.`);
    }
    return button;
  }

  function buttonOrLink(label: string): HTMLElement | null {
    return (
      [...(harness.routeNativeElement?.querySelectorAll<HTMLElement>('button, a') ?? [])].find(candidate =>
        candidate.textContent?.includes(label)
      ) ?? null
    );
  }
});
