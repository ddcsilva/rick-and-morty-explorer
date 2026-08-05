import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { createCharacter } from '../character-test-data';
import { CharacterCard } from './character-card';

describe(CharacterCard, () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('renders the card as an accessible route link', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter());
    await fixture.whenStable();

    const link = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/characters/1');
    expect(link.getAttribute('aria-label')).toContain('Rick Sanchez');
  });

  it('shows status as text in addition to color', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter({ status: 'Dead' }));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.character-card__status').textContent).toContain('Morto');
  });

  it('uses initials when an image is missing or broken', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter());
    await fixture.whenStable();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.character-card__image-fallback').textContent.trim()).toBe('RS');
  });

  it('prioritizes the leading image when requested', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter());
    fixture.componentRef.setInput('priority', true);
    await fixture.whenStable();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.loading).toBe('eager');
    expect(image.getAttribute('fetchpriority')).toBe('high');
  });
});
