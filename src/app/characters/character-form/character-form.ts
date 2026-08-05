import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormField, form, submit, validate } from '@angular/forms/signals';
import type { ValidationError } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import type { Character, CharacterDraft } from '../character';
import { CHARACTER_GENDERS, CHARACTER_STATUSES } from '../character';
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
  readonly saving = input(false);
  readonly submitted = output<CharacterDraft>();
  readonly cancelled = output<void>();

  protected readonly editing = computed(() => !!this.character());
  protected readonly statusOptions = CHARACTER_STATUSES;
  protected readonly genderOptions = CHARACTER_GENDERS;
  protected readonly statusLabel = characterStatusLabel;
  protected readonly genderLabel = characterGenderLabel;
  protected readonly model = linkedSignal<CharacterDraft>(() => toDraft(this.character()));
  protected readonly characterForm = form(this.model, path => {
    validate(path.name, ({ value }) => validateRequiredText(value(), 'Informe o nome do personagem.', 50));
    validate(path.species, ({ value }) => validateRequiredText(value(), 'Informe a espécie.', 30));
    validate(path.type, ({ value }) => validateOptionalText(value(), 50));
  });

  protected onSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (this.saving()) {
      return;
    }

    submit(this.characterForm, async () => {
      this.submitted.emit(normalizeDraft(this.model()));
    });
  }
}

function validateRequiredText(
  value: string,
  requiredMessage: string,
  maximumLength: number
): ValidationError | undefined {
  const length = value.trim().length;
  if (length === 0) {
    return { kind: 'required', message: requiredMessage };
  }
  if (length < 2) {
    return { kind: 'minLength', message: 'Use pelo menos 2 caracteres.' };
  }
  if (length > maximumLength) {
    return { kind: 'maxLength', message: `Use no máximo ${maximumLength} caracteres.` };
  }

  return undefined;
}

function validateOptionalText(value: string, maximumLength: number): ValidationError | undefined {
  return value.trim().length > maximumLength
    ? { kind: 'maxLength', message: `Use no máximo ${maximumLength} caracteres.` }
    : undefined;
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
