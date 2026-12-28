export const CHARACTER_STATUSES = ['Alive', 'Dead', 'unknown'] as const;
export const CHARACTER_GENDERS = ['Female', 'Male', 'Genderless', 'unknown'] as const;

export type CharacterStatus = (typeof CHARACTER_STATUSES)[number];
export type CharacterGender = (typeof CHARACTER_GENDERS)[number];

export interface CharacterLocation {
  readonly name: string;
  readonly url: string;
}

export interface Character {
  readonly id: number;
  readonly name: string;
  readonly status: CharacterStatus;
  readonly species: string;
  readonly type: string;
  readonly gender: CharacterGender;
  readonly origin: CharacterLocation;
  readonly location: CharacterLocation;
  readonly image: string;
  readonly episode: readonly string[];
  readonly url: string;
  readonly created: string;
}

export interface CharacterApiResponse {
  readonly info: {
    readonly count: number;
    readonly pages: number;
    readonly next: string | null;
    readonly prev: string | null;
  };
  readonly results: readonly Character[];
}

export interface CharacterDraft {
  readonly name: string;
  readonly status: CharacterStatus;
  readonly species: string;
  readonly gender: CharacterGender;
  readonly type: string;
}

export function isCharacter(value: unknown): value is Character {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const character = value as Partial<Character>;
  return (
    typeof character.id === 'number' &&
    Number.isSafeInteger(character.id) &&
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

export function parseCharacter(value: unknown): Character {
  if (!isCharacter(value)) {
    throw new Error('Invalid character response');
  }
  return value;
}

export function parseCharacterPage(value: unknown): CharacterApiResponse {
  const page = value as Partial<CharacterApiResponse> | null;
  if (
    !page?.info ||
    !Number.isSafeInteger(page.info.pages) ||
    page.info.pages < 0 ||
    !Array.isArray(page.results) ||
    !page.results.every(isCharacter)
  ) {
    throw new Error('Invalid character page');
  }
  return { info: page.info, results: page.results };
}
