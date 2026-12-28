import { describe, expect, it } from 'vitest';
import {
  characterGenderLabel,
  characterInitials,
  characterSpeciesLabel,
  characterStatusLabel,
} from './character-labels';

describe('character labels', () => {
  it.each([
    ['Alive', 'Vivo'],
    ['Dead', 'Morto'],
    ['unknown', 'Desconhecido'],
  ] as const)('translates the %s status', (status, label) => {
    expect(characterStatusLabel(status)).toBe(label);
  });

  it.each([
    ['Female', 'Feminino'],
    ['Male', 'Masculino'],
    ['Genderless', 'Sem gênero'],
    ['unknown', 'Desconhecido'],
  ] as const)('translates the %s gender', (gender, label) => {
    expect(characterGenderLabel(gender)).toBe(label);
  });

  it.each([
    ['Alien', 'Alienígena'],
    ['Animal', 'Animal'],
    ['Cronenberg', 'Cronenberg'],
    ['Disease', 'Doença'],
    ['Human', 'Humano'],
    ['Humanoid', 'Humanoide'],
    ['Mythological Creature', 'Criatura mitológica'],
    ['Poopybutthole', 'Poopybutthole'],
    ['Robot', 'Robô'],
    ['unknown', 'Desconhecido'],
  ])('translates the %s species when a localized label exists', (species, label) => {
    expect(characterSpeciesLabel(species)).toBe(label);
  });

  it('keeps an unknown species supplied by the API', () => {
    expect(characterSpeciesLabel('constructor')).toBe('constructor');
    expect(characterSpeciesLabel('Gazorpian')).toBe('Gazorpian');
  });

  it('uses a useful fallback for an empty species', () => {
    expect(characterSpeciesLabel('   ')).toBe('Desconhecido');
  });

  it('creates initials from at most two name parts', () => {
    expect(characterInitials('Rick Sanchez Smith')).toBe('RS');
    expect(characterInitials('Morty')).toBe('M');
    expect(characterInitials('   ')).toBe('');
  });
});
