import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import type { Character, CharacterApiResponse, CharacterDraft } from './character';
import { CharacterStorage } from './character-storage';

const CHARACTER_API_URL = 'https://rickandmortyapi.com/api/character';

@Injectable()
export class CharacterStore {
  private readonly storage = inject(CharacterStorage);
  private readonly localState = signal<readonly Character[]>(this.storage.load());
  private readonly searchState = signal('');
  private readonly pageState = signal(1);
  private readonly selectedIdState = signal<number | null>(null);

  private readonly debouncedSearch = toSignal(
    toObservable(this.searchState).pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' }
  );
  private readonly listRequestKey = computed(
    () => `${this.pageState()}|${this.debouncedSearch().trim().toLocaleLowerCase('pt-BR')}`
  );
  private readonly autoRetryKey = signal<string | null>(null);
  private readonly autoRetrying = signal(false);

  private readonly listResource = httpResource<CharacterApiResponse>(() => {
    const name = this.debouncedSearch().trim();
    return {
      url: CHARACTER_API_URL,
      params: {
        page: String(this.pageState()),
        ...(name ? { name } : {}),
      },
    };
  });

  private readonly detailResource = httpResource<Character>(() => {
    const id = this.selectedIdState();
    if (!id || this.findLocal(id)) {
      return undefined;
    }

    return `${CHARACTER_API_URL}/${id}`;
  });

  readonly searchTerm = this.searchState.asReadonly();
  readonly currentPage = this.pageState.asReadonly();
  readonly localCharacters = this.localState.asReadonly();
  readonly filteredLocalCharacters = computed(() => {
    const searchTerm = this.searchState().trim().toLocaleLowerCase('pt-BR');
    if (!searchTerm) {
      return this.localState();
    }

    return this.localState().filter(character => character.name.toLocaleLowerCase('pt-BR').includes(searchTerm));
  });
  readonly apiCharacters = computed(() => (this.listResource.hasValue() ? this.listResource.value().results : []));
  readonly totalPages = computed(() => (this.listResource.hasValue() ? this.listResource.value().info.pages : 0));
  readonly loading = computed(() => this.listResource.isLoading() || this.isAutoRetrying());
  readonly error = computed(() => (this.isAutoRetrying() ? null : this.mapListError(this.listResource.error())));
  readonly hasPreviousPage = computed(() => this.pageState() > 1);
  readonly hasNextPage = computed(() => this.pageState() < this.totalPages());
  readonly hasAnyCharacter = computed(
    () => this.filteredLocalCharacters().length > 0 || this.apiCharacters().length > 0
  );

  readonly selectedCharacter = computed(() => {
    const selectedId = this.selectedIdState();
    if (!selectedId) {
      return null;
    }

    return this.findLocal(selectedId) ?? (this.detailResource.hasValue() ? this.detailResource.value() : null);
  });
  readonly selectedIsLocal = computed(() => {
    const selectedId = this.selectedIdState();
    return !!selectedId && !!this.findLocal(selectedId);
  });
  readonly selectedLoading = computed(() => !this.selectedIsLocal() && this.detailResource.isLoading());
  readonly selectedError = computed(() => {
    const error = this.detailResource.error();
    if (!error) {
      return null;
    }

    return error instanceof HttpErrorResponse && error.status === 404
      ? 'Personagem não encontrado.'
      : 'Não foi possível carregar este personagem.';
  });

  constructor() {
    effect(() => this.retryTransientListError());
  }

  setSearchTerm(searchTerm: string): void {
    if (searchTerm === this.searchState()) {
      return;
    }

    this.searchState.set(searchTerm);
    this.pageState.set(1);
  }

  clearSearch(): void {
    this.setSearchTerm('');
  }

  previousPage(): boolean {
    if (!this.hasPreviousPage()) {
      return false;
    }

    this.pageState.update(page => page - 1);
    return true;
  }

  nextPage(): boolean {
    if (!this.hasNextPage()) {
      return false;
    }

    this.pageState.update(page => page + 1);
    return true;
  }

  retryList(): void {
    this.autoRetryKey.set(null);
    this.autoRetrying.set(false);
    this.listResource.reload();
  }

  selectCharacter(id: number): void {
    this.selectedIdState.set(Number.isInteger(id) && id > 0 ? id : null);
  }

  retrySelected(): void {
    this.detailResource.reload();
  }

  findLocal(id: number): Character | null {
    return this.localState().find(character => character.id === id) ?? null;
  }

  createCharacter(draft: CharacterDraft): Character {
    const character = this.storage.create(draft, this.localState());
    this.localState.update(characters => [character, ...characters]);
    return character;
  }

  updateCharacter(id: number, draft: CharacterDraft): Character {
    const updatedCharacter = this.storage.update(id, draft, this.localState());
    if (!updatedCharacter) {
      throw new Error('Personagem local não encontrado.');
    }

    this.localState.update(characters =>
      characters.map(character => (character.id === id ? updatedCharacter : character))
    );
    return updatedCharacter;
  }

  deleteCharacter(id: number): boolean {
    const deleted = this.storage.delete(id, this.localState());
    if (deleted) {
      this.localState.update(characters => characters.filter(character => character.id !== id));
    }

    return deleted;
  }

  private mapListError(error: unknown): string | null {
    if (!error || (error instanceof HttpErrorResponse && error.status === 404)) {
      return null;
    }

    return 'Não foi possível carregar os personagens da API.';
  }

  private isAutoRetrying(): boolean {
    return this.autoRetryKey() === this.listRequestKey() && this.autoRetrying();
  }

  private retryTransientListError(): void {
    const key = this.listRequestKey();
    const retryKey = this.autoRetryKey();
    const error = this.listResource.error();
    const loading = this.listResource.isLoading();

    if (retryKey && retryKey !== key) {
      this.autoRetryKey.set(null);
      this.autoRetrying.set(false);
      return;
    }

    if (!error) {
      if (this.autoRetrying() && !loading) {
        this.autoRetryKey.set(null);
        this.autoRetrying.set(false);
      }
      return;
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return;
    }

    if (retryKey !== key) {
      this.autoRetryKey.set(key);
      this.autoRetrying.set(true);
      this.listResource.reload();
      return;
    }

    if (this.autoRetrying() && !loading) {
      this.autoRetrying.set(false);
    }
  }
}
