import type { CharacterGender, CharacterStatus } from './character';

const statusLabels: Record<CharacterStatus, string> = {
  Alive: 'Vivo',
  Dead: 'Morto',
  unknown: 'Desconhecido',
};

const genderLabels: Record<CharacterGender, string> = {
  Female: 'Feminino',
  Male: 'Masculino',
  Genderless: 'Sem gênero',
  unknown: 'Desconhecido',
};

const speciesLabels: Record<string, string> = {
  Alien: 'Alienígena',
  Animal: 'Animal',
  Cronenberg: 'Cronenberg',
  Disease: 'Doença',
  Human: 'Humano',
  Humanoid: 'Humanoide',
  'Mythological Creature': 'Criatura mitológica',
  Poopybutthole: 'Poopybutthole',
  Robot: 'Robô',
  unknown: 'Desconhecido',
};

export function characterStatusLabel(status: CharacterStatus): string {
  return statusLabels[status];
}

export function characterGenderLabel(gender: CharacterGender): string {
  return genderLabels[gender];
}

export function characterSpeciesLabel(species: string): string {
  const normalizedSpecies = species.trim();
  if (!normalizedSpecies) {
    return 'Desconhecido';
  }

  return Object.hasOwn(speciesLabels, normalizedSpecies) ? speciesLabels[normalizedSpecies] : normalizedSpecies;
}

export function characterInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');
}
