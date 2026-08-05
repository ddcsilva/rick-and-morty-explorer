import { Component, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';

@Component({
  selector: 'ibm-character-create',
  imports: [CharacterForm],
  template: ` <ibm-character-form [saveError]="saveError()" (saved)="create($event)" (cancelled)="cancel()" /> `,
})
export class CharacterCreate {
  protected readonly saveError = signal<string | null>(null);
  private readonly store = inject(CharacterStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected async create(draft: CharacterDraft): Promise<void> {
    this.saveError.set(null);
    try {
      const character = this.store.createCharacter(draft);
      this.snackBar.open(`“${character.name}” foi criado.`, 'Fechar', {
        duration: 4500,
        panelClass: ['success-snackbar'],
      });
      await this.router.navigate(['/characters', character.id]);
    } catch (error) {
      this.saveError.set(error instanceof Error ? error.message : 'Não foi possível criar o personagem.');
      this.snackBar.open('Não foi possível criar o personagem.', 'Fechar', {
        duration: 4500,
        panelClass: ['error-snackbar'],
      });
    }
  }

  protected async cancel(): Promise<void> {
    await this.router.navigate(['/characters']);
  }
}
