import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';
import { createCharacter } from '../character-test-data';
import { CharacterCreate } from './character-create';

const draft: CharacterDraft = {
  name: 'Summer Smith',
  status: 'Alive',
  species: 'Human',
  gender: 'Female',
  type: '',
};

describe(CharacterCreate, () => {
  const createdCharacter = createCharacter({ id: 10_001, name: draft.name, image: '' });
  let createCharacterMock: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createCharacterMock = vi.fn(() => createdCharacter);
    navigate = vi.fn().mockResolvedValue(true);
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: CharacterStore, useValue: { createCharacter: createCharacterMock } },
        { provide: Router, useValue: { navigate } },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
      ],
    });
  });

  it('persists and notifies a valid draft once', async () => {
    let finishNavigation: (navigated: boolean) => void = () => undefined;
    navigate.mockImplementation(() => new Promise<boolean>(resolve => (finishNavigation = resolve)));
    const fixture = TestBed.createComponent(CharacterCreate);
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    form.submitted.emit(draft);

    expect(createCharacterMock).toHaveBeenCalledOnce();
    expect(snackBarOpen).toHaveBeenCalledWith(`“${draft.name}” foi criado.`, 'Fechar', {
      duration: 4500,
      panelClass: ['app-snackbar--success'],
    });
    expect(navigate).toHaveBeenCalledWith(['/characters', createdCharacter.id]);

    finishNavigation(true);
    await fixture.whenStable();
  });

  it('shows persistence errors inline without a duplicate snackbar', async () => {
    createCharacterMock.mockImplementation(() => {
      throw new Error('Storage indisponível.');
    });
    const fixture = TestBed.createComponent(CharacterCreate);
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Storage indisponível.');
    expect(snackBarOpen).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('uses a stable message when storage throws a non-Error value', async () => {
    createCharacterMock.mockImplementation(() => {
      throw 'Storage rejected the operation';
    });
    const fixture = TestBed.createComponent(CharacterCreate);
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Não foi possível criar o personagem.');
    expect(snackBarOpen).not.toHaveBeenCalled();
  });

  it('returns to the character list when the form is cancelled', async () => {
    const fixture = TestBed.createComponent(CharacterCreate);
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.cancelled.emit();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith(['/characters']);
    expect(createCharacterMock).not.toHaveBeenCalled();
  });
});
