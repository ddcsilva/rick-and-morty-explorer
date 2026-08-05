import { Component, computed, input, linkedSignal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import type { Character } from '../character';
import { characterInitials, characterSpeciesLabel, characterStatusLabel } from '../character-labels';

@Component({
  selector: 'ibm-character-card',
  imports: [MatCardModule, RouterLink],
  templateUrl: './character-card.html',
  styleUrl: './character-card.scss',
})
export class CharacterCard {
  readonly character = input.required<Character>();
  readonly local = input(false);
  readonly priority = input(false);

  protected readonly imageUnavailable = linkedSignal(() => !this.character().image);
  protected readonly initials = computed(() => characterInitials(this.character().name));
  protected readonly species = computed(() => characterSpeciesLabel(this.character().species));
  protected readonly status = computed(() => characterStatusLabel(this.character().status));
  protected readonly statusTone = computed(() => this.character().status.toLowerCase());

  protected useImageFallback(): void {
    this.imageUnavailable.set(true);
  }
}
