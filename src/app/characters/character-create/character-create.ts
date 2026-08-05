import { Component, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import type { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';

@Component({
  selector: 'ibm-character-create',
  imports: [CharacterForm],
  templateUrl: './character-create.html',
})
export class CharacterCreate {
  protected readonly saveError = signal<string | null>(null);
  protected readonly saving = signal(false);
  private readonly store = inject(CharacterStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected async create(draft: CharacterDraft): Promise<void> {
    if (this.saving()) {
      return;
    }

    this.saveError.set(null);
    this.saving.set(true);
    try {
      const character = this.store.createCharacter(draft);
      this.snackBar.open(`“${character.name}” foi criado.`, 'Fechar', {
        duration: 4500,
        panelClass: ['app-snackbar--success'],
      });
      await this.router.navigate(['/characters', character.id]);
    } catch (error) {
      this.saveError.set(error instanceof Error ? error.message : 'Não foi possível criar o personagem.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async cancel(): Promise<void> {
    await this.router.navigate(['/characters']);
  }
}
