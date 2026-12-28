import { Component, computed, inject } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { CharacterCard } from '../character-card/character-card';
import { CharacterStore } from '../character-store';

@Component({
  selector: 'ibm-character-list',
  imports: [CharacterCard, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, RouterLink],
  templateUrl: './character-list.html',
  styleUrl: './character-list.scss',
})
export class CharacterList implements OnDestroy {
  protected readonly store = inject(CharacterStore);
  protected readonly skeletons = Array.from({ length: 8 }, (_, index) => index);
  protected readonly localCharacterCountLabel = computed(() => {
    const count = this.store.filteredLocalCharacters().length;
    return `${count} ${count === 1 ? 'personagem local' : 'personagens locais'}`;
  });

  constructor() {
    this.store.activateList();
  }

  ngOnDestroy(): void {
    this.store.deactivateList();
  }

  protected search(event: Event): void {
    this.store.setSearchTerm((event.target as HTMLInputElement).value);
  }

  protected clearSearch(searchInput: HTMLInputElement): void {
    this.store.clearSearch();
    queueMicrotask(() => searchInput.focus());
  }

  protected previousPage(apiHeading: HTMLElement): void {
    if (this.store.previousPage()) {
      this.focusApiSection(apiHeading);
    }
  }

  protected nextPage(apiHeading: HTMLElement): void {
    if (this.store.nextPage()) {
      this.focusApiSection(apiHeading);
    }
  }

  private focusApiSection(apiHeading: HTMLElement): void {
    queueMicrotask(() => {
      apiHeading.focus({ preventScroll: true });
      apiHeading.scrollIntoView({
        behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }
}
