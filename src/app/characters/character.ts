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
