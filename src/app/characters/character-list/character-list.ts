import type { ElementRef } from '@angular/core';
import { Component, computed, inject, viewChild } from '@angular/core';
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
export class CharacterList {
  protected readonly store = inject(CharacterStore);
  protected readonly skeletons = Array.from({ length: 8 }, (_, index) => index);
  protected readonly localCharacterCountLabel = computed(() => {
    const count = this.store.filteredLocalCharacters().length;
    return `${count} ${count === 1 ? 'personagem local' : 'personagens locais'}`;
  });
  private readonly apiHeading = viewChild<ElementRef<HTMLElement>>('apiHeading');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  protected search(event: Event): void {
    this.store.setSearchTerm((event.target as HTMLInputElement).value);
  }

  protected clearSearch(): void {
    this.store.clearSearch();
    queueMicrotask(() => this.searchInput()?.nativeElement.focus());
  }

  protected previousPage(): void {
    if (this.store.previousPage()) {
      this.focusApiSection();
    }
  }

  protected nextPage(): void {
    if (this.store.nextPage()) {
      this.focusApiSection();
    }
  }

  private focusApiSection(): void {
    queueMicrotask(() => {
      const heading = this.apiHeading()?.nativeElement;
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({
        behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }
}
