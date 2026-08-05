import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { CHARACTER_GENDERS, CHARACTER_STATUSES, Character, CharacterDraft } from '../character';
import { characterGenderLabel, characterStatusLabel } from '../character-labels';

const EMPTY_DRAFT: CharacterDraft = {
  name: '',
  status: 'Alive',
  species: '',
  gender: 'unknown',
  type: '',
};

@Component({
  selector: 'ibm-character-form',
  imports: [
    FormField,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './character-form.html',
  styleUrl: './character-form.scss',
})
export class CharacterForm {
  readonly character = input<Character | null>(null);
  readonly saveError = input<string | null>(null);
  readonly saved = output<CharacterDraft>();
  readonly cancelled = output<void>();

  protected readonly editing = computed(() => !!this.character());
  protected readonly statusOptions = CHARACTER_STATUSES;
  protected readonly genderOptions = CHARACTER_GENDERS;
  protected readonly statusLabel = characterStatusLabel;
  protected readonly genderLabel = characterGenderLabel;
  protected readonly saving = signal(false);
  protected readonly model = linkedSignal<CharacterDraft>(() => toDraft(this.character()));
  protected readonly characterForm = form(this.model, path => {
    required(path.name, { message: 'Informe o nome do personagem.' });
    minLength(path.name, 2, { message: 'Use pelo menos 2 caracteres.' });
    maxLength(path.name, 50, { message: 'Use no máximo 50 caracteres.' });
    required(path.status, { message: 'Selecione o status.' });
    required(path.gender, { message: 'Selecione o gênero.' });
    required(path.species, { message: 'Informe a espécie.' });
    minLength(path.species, 2, { message: 'Use pelo menos 2 caracteres.' });
    maxLength(path.species, 30, { message: 'Use no máximo 30 caracteres.' });
    maxLength(path.type, 50, { message: 'Use no máximo 50 caracteres.' });
  });

  protected onSubmit(event: SubmitEvent): void {
    event.preventDefault();
    submit(this.characterForm, async () => {
      this.saving.set(true);
      this.saved.emit(normalizeDraft(this.model()));
      await Promise.resolve();
      this.saving.set(false);
    });
  }
}

function toDraft(character: Character | null): CharacterDraft {
  if (!character) {
    return { ...EMPTY_DRAFT };
  }

  return {
    name: character.name,
    status: character.status,
    species: character.species,
    gender: character.gender,
    type: character.type,
  };
}

function normalizeDraft(draft: CharacterDraft): CharacterDraft {
  return {
    ...draft,
    name: draft.name.trim(),
    species: draft.species.trim(),
    type: draft.type.trim(),
  };
}
