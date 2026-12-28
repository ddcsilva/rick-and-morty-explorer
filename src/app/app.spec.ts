import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe(App, () => {
  it('renders an accessible application shell with its primary destinations', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);

    await fixture.whenStable();

    const skipLink = fixture.nativeElement.querySelector('.app-shell__skip-link') as HTMLAnchorElement;
    const navigation = fixture.nativeElement.querySelector('nav') as HTMLElement;
    const characterLink = navigation.querySelector('a') as HTMLAnchorElement;
    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    const externalLinks = [...fixture.nativeElement.querySelectorAll('footer a')] as HTMLAnchorElement[];
    expect(skipLink.getAttribute('href')).toBe('#main-content');
    expect(navigation.getAttribute('aria-label')).toBe('Navegação principal');
    expect(characterLink.getAttribute('href')).toBe('/characters');
    expect(main.id).toBe('main-content');
    skipLink.focus();
    const click = new MouseEvent('click', { cancelable: true });
    skipLink.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(main);
    expect(externalLinks).toHaveLength(2);
    expect(externalLinks.every(link => link.target === '_blank' && link.rel === 'noopener noreferrer')).toBe(true);
  });
});
