import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Character } from '../character';
import { CharacterStore } from '../character-store';
import { createCharacter } from '../character-test-data';
import { CharacterList } from './character-list';

describe(CharacterList, () => {
  const searchTerm = signal('');
  const localCharacters = signal<readonly Character[]>([]);
  const apiCharacters = signal<readonly Character[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const currentPage = signal(1);
  const totalPages = signal(0);
  const hasPreviousPage = signal(false);
  const hasNextPage = signal(false);
  const hasAnyCharacter = signal(false);
  const setSearchTerm = vi.fn((value: string) => searchTerm.set(value));
  const clearSearch = vi.fn(() => searchTerm.set(''));
  const previousPage = vi.fn(() => false);
  const nextPage = vi.fn(() => false);
  const retryList = vi.fn();
  const activateList = vi.fn();
  const deactivateList = vi.fn();
  const store = {
    searchTerm,
    filteredLocalCharacters: localCharacters,
    apiCharacters,
    loading,
    error,
    currentPage,
    totalPages,
    hasPreviousPage,
    hasNextPage,
    hasAnyCharacter,
    setSearchTerm,
    clearSearch,
    previousPage,
    nextPage,
    retryList,
    activateList,
    deactivateList,
  };
  let originalScrollIntoView: typeof HTMLElement.prototype.scrollIntoView | undefined;
  let originalMatchMedia: PropertyDescriptor | undefined;

  beforeEach(() => {
    searchTerm.set('');
    localCharacters.set([]);
    apiCharacters.set([]);
    loading.set(false);
    error.set(null);
    currentPage.set(1);
    totalPages.set(0);
    hasPreviousPage.set(false);
    hasNextPage.set(false);
    hasAnyCharacter.set(false);
    vi.clearAllMocks();
    originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    originalMatchMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    Reflect.deleteProperty(globalThis, 'matchMedia');
    TestBed.configureTestingModule({
      providers: [{ provide: CharacterStore, useValue: store }, provideRouter([])],
    });
  });

  afterEach(() => {
    if (originalScrollIntoView) {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
    if (originalMatchMedia) {
      Object.defineProperty(globalThis, 'matchMedia', originalMatchMedia);
    } else {
      Reflect.deleteProperty(globalThis, 'matchMedia');
    }
  });

  it('renders local counts and the API loading skeleton without an empty-state announcement', async () => {
    localCharacters.set([createCharacter({ id: 10_001, name: 'Local Rick', image: '' })]);
    loading.set(true);
    hasAnyCharacter.set(true);
    const fixture = TestBed.createComponent(CharacterList);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('1 personagem local');
    expect(activateList).toHaveBeenCalledOnce();

    expect(fixture.nativeElement.querySelectorAll('.character-list__skeleton-card')).toHaveLength(8);
    expect(fixture.nativeElement.querySelector('.character-list__empty')).toBeNull();

    localCharacters.set([
      createCharacter({ id: 10_001, name: 'Local Rick', image: '' }),
      createCharacter({ id: 10_002, name: 'Local Morty', image: '' }),
    ]);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('2 personagens locais');

    fixture.destroy();
    expect(deactivateList).toHaveBeenCalledOnce();
  });

  it('keeps local content visible beside an API error and delegates its retry action', async () => {
    localCharacters.set([createCharacter({ id: 10_001, name: 'Offline Rick', image: '' })]);
    error.set('A API não respondeu.');
    hasAnyCharacter.set(true);
    const fixture = TestBed.createComponent(CharacterList);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const retryButton = await loader.getHarness(MatButtonHarness.with({ text: 'Tentar novamente' }));
    await retryButton.click();

    expect(fixture.nativeElement.textContent).toContain('Offline Rick');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('A API não respondeu.');
    expect(retryList).toHaveBeenCalledOnce();
  });

  it('searches, clears a resultless query from both actions and restores input focus', async () => {
    searchTerm.set('Smi');
    const fixture = TestBed.createComponent(CharacterList);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
    const searchInput = await loader.getHarness(MatInputHarness);

    await searchInput.setValue('Smith');
    expect(setSearchTerm).toHaveBeenCalledWith('Smith');

    const emptyClearButton = await loader.getHarness(MatButtonHarness.with({ text: 'Limpar busca' }));
    await emptyClearButton.click();
    await fixture.whenStable();
    expect(clearSearch).toHaveBeenCalledOnce();
    expect(await searchInput.isFocused()).toBe(true);

    searchTerm.set('Morty');
    await fixture.whenStable();
    const suffixClearButton = await loader.getHarness(
      MatButtonHarness.with({ selector: '[aria-label="Limpar busca"]' })
    );
    await suffixClearButton.click();
    await fixture.whenStable();
    expect(clearSearch).toHaveBeenCalledTimes(2);
    expect(await searchInput.isFocused()).toBe(true);
  });

  it('explains why only local matches are visible', async () => {
    searchTerm.set('Luna');
    localCharacters.set([createCharacter({ id: 10_001, name: 'Luna', image: '' })]);
    hasAnyCharacter.set(true);
    const fixture = TestBed.createComponent(CharacterList);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Nenhum personagem da API');
    expect(fixture.nativeElement.querySelector('.character-list__empty')).toBeNull();
  });

  it('offers useful recovery actions when no character is available', async () => {
    const fixture = TestBed.createComponent(CharacterList);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const retryButton = await loader.getHarness(MatButtonHarness.with({ text: 'Tentar novamente' }));
    await retryButton.click();
    const createLink = fixture.nativeElement.querySelector('.character-list__empty a') as HTMLAnchorElement;

    expect(fixture.nativeElement.textContent).toContain('Nenhum personagem disponível');
    expect(createLink.getAttribute('href')).toBe('/characters/new');
    expect(retryList).toHaveBeenCalledOnce();
  });

  it('changes pages only when the store accepts navigation and respects reduced motion', async () => {
    apiCharacters.set([createCharacter()]);
    currentPage.set(2);
    totalPages.set(4);
    hasPreviousPage.set(true);
    hasNextPage.set(true);
    hasAnyCharacter.set(true);
    const fixture = TestBed.createComponent(CharacterList);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
    const heading = fixture.nativeElement.querySelector('#api-heading') as HTMLElement;
    const scrollIntoView = vi.mocked(heading.scrollIntoView);
    const previousButton = await loader.getHarness(MatButtonHarness.with({ text: /Anterior/ }));
    const nextButton = await loader.getHarness(MatButtonHarness.with({ text: /Próxima/ }));

    previousPage.mockReturnValueOnce(false);
    nextPage.mockReturnValueOnce(false);
    await previousButton.click();
    await nextButton.click();
    await fixture.whenStable();
    expect(scrollIntoView).not.toHaveBeenCalled();

    nextPage.mockReturnValueOnce(true);
    await nextButton.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(heading);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });

    installMatchMedia(true);
    previousPage.mockReturnValueOnce(true);
    await previousButton.click();
    await fixture.whenStable();
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'auto', block: 'start' });
  });

  function installMatchMedia(matches: boolean): void {
    const mediaQueryList: MediaQueryList = {
      matches,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
    Object.defineProperty(globalThis, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => mediaQueryList),
    });
  }
});
