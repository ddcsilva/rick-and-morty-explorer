import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import type { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';

@Component({
  selector: 'ibm-character-edit',
  imports: [CharacterForm, MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './character-edit.html',
  styleUrl: './character-edit.scss',
})
export class CharacterEdit {
  readonly id = input.required({ transform: numberAttribute });

  protected readonly saveError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly character = computed(() => this.store.findLocal(this.id()));
  private readonly store = inject(CharacterStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected async update(draft: CharacterDraft): Promise<void> {
    const character = this.character();
    if (!character || this.saving()) {
      return;
    }

    this.saveError.set(null);
    this.saving.set(true);
    try {
      const updatedCharacter = this.store.updateCharacter(character.id, draft);
      this.snackBar.open(`“${updatedCharacter.name}” foi atualizado.`, 'Fechar', {
        duration: 4500,
        panelClass: ['app-snackbar--success'],
      });
      await this.router.navigate(['/characters', updatedCharacter.id]);
    } catch (error) {
      this.saveError.set(error instanceof Error ? error.message : 'Não foi possível salvar as alterações.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async cancel(): Promise<void> {
    await this.router.navigate(['/characters', this.id()]);
  }
}
