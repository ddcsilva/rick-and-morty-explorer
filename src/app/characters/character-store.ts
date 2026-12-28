import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import type { Character, CharacterDraft } from './character';
import { parseCharacter, parseCharacterPage } from './character';
import { CharacterStorage } from './character-storage';

const CHARACTER_API_URL = 'https://rickandmortyapi.com/api/character';

const RATE_LIMIT_MESSAGE = 'Limite de consultas da API atingido. Aguarde alguns minutos antes de tentar novamente.';

@Injectable()
export class CharacterStore {
  private readonly storage = inject(CharacterStorage);
  private readonly localState = signal<readonly Character[]>(this.storage.load());
  private readonly searchState = signal('');
  private readonly selectedIdState = signal<number | null>(null);
  private readonly listActiveState = signal(false);

  private readonly debouncedSearch = toSignal(
    toObservable(this.searchState).pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' }
  );
  private readonly pageState = linkedSignal(() => {
    this.debouncedSearch();
    return 1;
  });
  private readonly listResource = httpResource(
    () => {
      if (!this.listActiveState()) {
        return undefined;
      }

      const name = this.debouncedSearch().trim();
      return {
        url: CHARACTER_API_URL,
        timeout: 15_000,
        params: {
          page: String(this.pageState()),
          ...(name ? { name } : {}),
        },
      };
    },
    { parse: parseCharacterPage }
  );

  private readonly detailResource = httpResource(
    () => {
      const id = this.selectedIdState();
      if (!id || this.findLocal(id)) {
        return undefined;
      }

      return { url: `${CHARACTER_API_URL}/${id}`, timeout: 15_000 };
    },
    { parse: parseCharacter }
  );

  readonly searchTerm = this.searchState.asReadonly();
  readonly currentPage = this.pageState.asReadonly();
  readonly filteredLocalCharacters = computed(() => {
    const searchTerm = this.searchState().trim().toLocaleLowerCase('pt-BR');
    if (!searchTerm) {
      return this.localState();
    }

    return this.localState().filter(character => character.name.toLocaleLowerCase('pt-BR').includes(searchTerm));
  });
  readonly apiCharacters = computed(() => (this.listResource.hasValue() ? this.listResource.value().results : []));
  readonly totalPages = computed(() => (this.listResource.hasValue() ? this.listResource.value().info.pages : 0));
  readonly loading = computed(() => this.searchState() !== this.debouncedSearch() || this.listResource.isLoading());
  readonly error = computed(() => this.mapListError(this.listResource.error()));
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

    if (error instanceof HttpErrorResponse && error.status === 429) {
      return RATE_LIMIT_MESSAGE;
    }
    return error instanceof HttpErrorResponse && error.status === 404
      ? 'Personagem não encontrado.'
      : 'Não foi possível carregar este personagem.';
  });

  setSearchTerm(searchTerm: string): void {
    if (searchTerm === this.searchState()) {
      return;
    }

    this.searchState.set(searchTerm);
  }

  activateList(): void {
    this.listActiveState.set(true);
  }

  deactivateList(): void {
    this.listActiveState.set(false);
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
    this.listResource.reload();
  }

  selectCharacter(id: number | null): void {
    this.selectedIdState.set(id !== null && Number.isSafeInteger(id) && id > 0 ? id : null);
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
      if (this.selectedIdState() === id) {
        this.selectedIdState.set(null);
      }
      this.localState.update(characters => characters.filter(character => character.id !== id));
    }

    return deleted;
  }

  private mapListError(error: unknown): string | null {
    if (!error || (error instanceof HttpErrorResponse && error.status === 404 && this.debouncedSearch().trim())) {
      return null;
    }

    return error instanceof HttpErrorResponse && error.status === 429
      ? RATE_LIMIT_MESSAGE
      : 'Não foi possível carregar os personagens da API.';
  }
}
