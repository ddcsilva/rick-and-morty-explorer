import { describe, expect, it } from 'vitest';
import {
  characterGenderLabel,
  characterInitials,
  characterSpeciesLabel,
  characterStatusLabel,
} from './character-labels';

describe('character labels', () => {
  it('translates known statuses', () => {
    expect(characterStatusLabel('Alive')).toBe('Vivo');
    expect(characterStatusLabel('Dead')).toBe('Morto');
    expect(characterStatusLabel('unknown')).toBe('Desconhecido');
  });

  it('translates known genders', () => {
    expect(characterGenderLabel('Female')).toBe('Feminino');
    expect(characterGenderLabel('Genderless')).toBe('Sem gênero');
  });

  it('keeps an unknown species supplied by the API', () => {
    expect(characterSpeciesLabel('Gazorpian')).toBe('Gazorpian');
  });

  it('uses a useful fallback for an empty species', () => {
    expect(characterSpeciesLabel('   ')).toBe('Desconhecido');
  });

  it('creates initials from at most two name parts', () => {
    expect(characterInitials('Rick Sanchez Smith')).toBe('RS');
    expect(characterInitials('Morty')).toBe('M');
  });
});
