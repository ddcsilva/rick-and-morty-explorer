import { Injectable } from '@angular/core';
import type { Character, CharacterDraft } from './character';
import { isCharacter } from './character';

const STORAGE_KEY = 'rick-morty-local-characters';
const COUNTER_KEY = 'rick-morty-character-counter';
const MINIMUM_LOCAL_ID = 10_000;

@Injectable()
export class CharacterStorage {
  private snapshot: string | null = null;

  load(): Character[] {
    try {
      const serializedCharacters = this.storage?.getItem(STORAGE_KEY) ?? null;
      this.snapshot = serializedCharacters;
      if (!serializedCharacters) {
        return [];
      }

      const parsedCharacters: unknown = JSON.parse(serializedCharacters);
      if (!Array.isArray(parsedCharacters)) {
        return [];
      }

      const unique = new Map<number, Character>();
      for (const character of parsedCharacters) {
        if (isCharacter(character) && character.id >= MINIMUM_LOCAL_ID && !unique.has(character.id)) {
          // Local drafts have no image field. Never request a persisted remote avatar.
          unique.set(character.id, { ...character, image: '' });
        }
      }
      return [...unique.values()];
    } catch {
      return [];
    }
  }

  create(draft: CharacterDraft, characters: readonly Character[]): Character {
    const character: Character = {
      id: this.nextId(characters),
      ...draft,
      origin: { name: 'Local Creation', url: '' },
      location: { name: 'Local Storage', url: '' },
      image: '',
      episode: [],
      url: '',
      created: new Date().toISOString(),
    };

    this.persist([character, ...characters]);
    try {
      this.storage?.setItem(COUNTER_KEY, String(character.id));
    } catch {
      // The saved collection also supplies the highest id if the legacy counter is unavailable.
    }
    return character;
  }

  update(id: number, draft: CharacterDraft, characters: readonly Character[]): Character | null {
    const existingCharacter = characters.find(character => character.id === id);
    if (!existingCharacter) {
      return null;
    }

    const updatedCharacter: Character = {
      ...existingCharacter,
      ...draft,
      image: '',
    };
    this.persist(characters.map(character => (character.id === id ? updatedCharacter : character)));
    return updatedCharacter;
  }

  delete(id: number, characters: readonly Character[]): boolean {
    const remainingCharacters = characters.filter(character => character.id !== id);
    if (remainingCharacters.length === characters.length) {
      return false;
    }

    this.persist(remainingCharacters);
    return true;
  }

  private get storage(): Storage | null {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private nextId(characters: readonly Character[]): number {
    const highestCharacterId = characters.reduce(
      (highestId, character) => Math.max(highestId, character.id),
      MINIMUM_LOCAL_ID
    );
    const storedCounter = Number(this.storage?.getItem(COUNTER_KEY));
    const nextId =
      Math.max(
        highestCharacterId,
        Number.isSafeInteger(storedCounter) && storedCounter < Number.MAX_SAFE_INTEGER ? storedCounter : 0
      ) + 1;

    if (!Number.isSafeInteger(nextId)) {
      throw new Error('Não foi possível gerar um identificador local.');
    }

    return nextId;
  }

  private persist(characters: readonly Character[]): void {
    const storage = this.storage;
    if (!storage) {
      throw new Error('O armazenamento local não está disponível neste navegador.');
    }

    // Guard against replacing a newer collection from another tab with stale state.
    if (storage.getItem(STORAGE_KEY) !== this.snapshot) {
      throw new Error('A coleção mudou em outra aba. Recarregue a página antes de continuar.');
    }

    try {
      const serialized = JSON.stringify(characters);
      storage.setItem(STORAGE_KEY, serialized);
      this.snapshot = serialized;
    } catch {
      throw new Error('Não foi possível salvar o personagem. Verifique o espaço disponível.');
    }
  }
}
