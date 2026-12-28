import { Component, computed, effect, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  characterGenderLabel,
  characterInitials,
  characterSpeciesLabel,
  characterStatusLabel,
} from '../character-labels';
import { CharacterStore } from '../character-store';
import { DeleteConfirmationDialog } from '../delete-confirmation-dialog/delete-confirmation-dialog';

@Component({
  selector: 'ibm-character-detail',
  imports: [MatButtonModule, MatCardModule, MatDialogModule, MatIconModule, RouterLink],
  templateUrl: './character-detail.html',
  styleUrl: './character-detail.scss',
})
export class CharacterDetail {
  readonly id = input.required({ transform: numberAttribute });

  protected readonly store = inject(CharacterStore);
  protected readonly invalidId = computed(() => !Number.isSafeInteger(this.id()) || this.id() <= 0);
  protected readonly errorMessage = computed(() =>
    this.invalidId() ? 'O identificador informado é inválido.' : this.store.selectedError()
  );
  protected readonly loading = computed(
    () =>
      !this.invalidId() &&
      (this.store.selectedLoading() || (!this.store.selectedCharacter() && !this.store.selectedError()))
  );
  protected readonly imageUnavailable = linkedSignal(() => !this.store.selectedCharacter()?.image);
  protected readonly initials = characterInitials;
  protected readonly statusLabel = characterStatusLabel;
  protected readonly speciesLabel = characterSpeciesLabel;
  protected readonly genderLabel = characterGenderLabel;
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  constructor() {
    effect(onCleanup => {
      this.store.selectCharacter(this.id());
      onCleanup(() => this.store.selectCharacter(null));
    });
  }

  protected useImageFallback(): void {
    this.imageUnavailable.set(true);
  }

  protected async deleteCharacter(): Promise<void> {
    const character = this.store.selectedCharacter();
    if (!character || !this.store.selectedIsLocal()) {
      return;
    }

    const confirmed = await firstValueFrom(
      this.dialog
        .open(DeleteConfirmationDialog, {
          data: { characterName: character.name },
          role: 'alertdialog',
          width: '440px',
          maxWidth: 'calc(100vw - 32px)',
          ariaLabelledBy: 'delete-dialog-title',
          ariaDescribedBy: 'delete-dialog-description delete-dialog-warning',
          restoreFocus: true,
        })
        .afterClosed()
    );

    if (!confirmed) {
      return;
    }

    try {
      if (!this.store.deleteCharacter(character.id)) {
        throw new Error('Não foi possível excluir o personagem.');
      }

      this.snackBar.open(`“${character.name}” foi excluído.`, 'Fechar', {
        duration: 4500,
        panelClass: ['app-snackbar--success'],
      });
      await this.router.navigate(['/characters']);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível excluir o personagem.';
      this.snackBar.open(message, 'Fechar', {
        duration: 4500,
        panelClass: ['app-snackbar--error'],
      });
    }
  }
}
