import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';

@Component({
  selector: 'ibm-character-edit',
  imports: [CharacterForm, MatButtonModule, MatIconModule, RouterLink],
  template: `
    @if (character(); as editableCharacter) {
      <ibm-character-form
        [character]="editableCharacter"
        [saveError]="saveError()"
        (saved)="update($event)"
        (cancelled)="cancel()"
      />
    } @else {
      <section class="edit-error" role="alert">
        <mat-icon aria-hidden="true">lock</mat-icon>
        <h1>Este personagem não pode ser editado</h1>
        <p>A edição está disponível apenas para personagens criados neste navegador.</p>
        <a mat-flat-button routerLink="/characters">Voltar para personagens</a>
      </section>
    }
  `,
  styles: `
    .edit-error {
      max-width: 560px;
      margin-inline: auto;
      padding: var(--space-8);
      text-align: center;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-panel);
    }

    .edit-error mat-icon {
      width: 48px;
      height: 48px;
      color: var(--color-primary);
      font-size: 48px;
    }

    .edit-error h1 {
      margin: var(--space-4) 0 var(--space-2);
      font-size: 1.5rem;
    }

    .edit-error p {
      margin: 0 0 var(--space-6);
      color: var(--color-text-muted);
    }
  `,
})
export class CharacterEdit {
  readonly id = input.required<string>();

  protected readonly saveError = signal<string | null>(null);
  protected readonly characterId = computed(() => Number(this.id()));
  protected readonly character = computed(() => this.store.findLocal(this.characterId()));
  private readonly store = inject(CharacterStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected async update(draft: CharacterDraft): Promise<void> {
    const character = this.character();
    if (!character) {
      return;
    }

    this.saveError.set(null);
    try {
      const updatedCharacter = this.store.updateCharacter(character.id, draft);
      this.snackBar.open(`“${updatedCharacter.name}” foi atualizado.`, 'Fechar', {
        duration: 4500,
        panelClass: ['success-snackbar'],
      });
      await this.router.navigate(['/characters', updatedCharacter.id]);
    } catch (error) {
      this.saveError.set(error instanceof Error ? error.message : 'Não foi possível salvar as alterações.');
      this.snackBar.open('Não foi possível salvar as alterações.', 'Fechar', {
        duration: 4500,
        panelClass: ['error-snackbar'],
      });
    }
  }

  protected async cancel(): Promise<void> {
    await this.router.navigate(['/characters', this.characterId()]);
  }
}
