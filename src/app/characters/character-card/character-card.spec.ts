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
    expect(link.textContent).toContain('Ver detalhes de');
    expect(link.textContent).toContain('Rick Sanchez');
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

  it('renders the fallback immediately when no image was supplied', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter({ image: '' }));

    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.querySelector('.character-card__image-fallback').textContent.trim()).toBe('RS');
  });

  it('resets a previous image failure when a different character is rendered', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter());
    await fixture.whenStable();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    await fixture.whenStable();

    fixture.componentRef.setInput(
      'character',
      createCharacter({ id: 2, name: 'Morty Smith', image: 'https://example.com/morty.jpg' })
    );
    await fixture.whenStable();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.src).toBe('https://example.com/morty.jpg');
    expect(image.alt).toBe('');
  });

  it('identifies locally created characters without hiding their status', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter({ species: 'Alien', status: 'unknown' }));
    fixture.componentRef.setInput('local', true);

    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.character-card__local-label').textContent).toContain('Local');
    expect(fixture.nativeElement.querySelector('.character-card__species').textContent).toContain('Alienígena');
    expect(fixture.nativeElement.querySelector('.character-card__status').textContent).toContain('Desconhecido');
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

  it('lazy-loads non-priority images', async () => {
    const fixture = TestBed.createComponent(CharacterCard);
    fixture.componentRef.setInput('character', createCharacter());

    await fixture.whenStable();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.loading).toBe('lazy');
    expect(image.hasAttribute('fetchpriority')).toBe(false);
  });
});
