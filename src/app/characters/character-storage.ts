import { Injectable } from '@angular/core';
import type { Character, CharacterDraft } from './character';
import { CHARACTER_GENDERS, CHARACTER_STATUSES } from './character';

const STORAGE_KEY = 'rick-morty-local-characters';
const COUNTER_KEY = 'rick-morty-character-counter';
const MINIMUM_LOCAL_ID = 10_000;

@Injectable()
export class CharacterStorage {
  load(): Character[] {
    try {
      const serializedCharacters = this.storage?.getItem(STORAGE_KEY);
      if (!serializedCharacters) {
        return [];
      }

      const parsedCharacters: unknown = JSON.parse(serializedCharacters);
      if (!Array.isArray(parsedCharacters)) {
        return [];
      }

      return parsedCharacters.filter(isCharacter).map(removeLegacyRemoteAvatar);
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
      image: removeLegacyRemoteAvatar(existingCharacter).image,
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
    const storedCounter = Number.parseInt(this.storage?.getItem(COUNTER_KEY) ?? '', 10);
    const nextId = Math.max(highestCharacterId, Number.isFinite(storedCounter) ? storedCounter : 0) + 1;

    try {
      this.storage?.setItem(COUNTER_KEY, String(nextId));
    } catch {
      // Persisting the character below reports a useful error if storage is unavailable.
    }
    return nextId;
  }

  private persist(characters: readonly Character[]): void {
    const storage = this.storage;
    if (!storage) {
      throw new Error('O armazenamento local não está disponível neste navegador.');
    }

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(characters));
    } catch {
      throw new Error('Não foi possível salvar o personagem. Verifique o espaço disponível.');
    }
  }
}

function isCharacter(value: unknown): value is Character {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const character = value as Partial<Character>;
  return (
    typeof character.id === 'number' &&
    Number.isInteger(character.id) &&
    character.id > 0 &&
    typeof character.name === 'string' &&
    typeof character.species === 'string' &&
    typeof character.type === 'string' &&
    typeof character.image === 'string' &&
    typeof character.url === 'string' &&
    typeof character.created === 'string' &&
    CHARACTER_STATUSES.some(status => status === character.status) &&
    CHARACTER_GENDERS.some(gender => gender === character.gender) &&
    Array.isArray(character.episode) &&
    character.episode.every(episode => typeof episode === 'string') &&
    isCharacterLocation(character.origin) &&
    isCharacterLocation(character.location)
  );
}

function isCharacterLocation(value: unknown): value is Character['location'] {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const location = value as Partial<Character['location']>;
  return typeof location.name === 'string' && typeof location.url === 'string';
}

function removeLegacyRemoteAvatar(character: Character): Character {
  if (!character.image.includes('ui-avatars.com')) {
    return character;
  }

  return { ...character, image: '' };
}
