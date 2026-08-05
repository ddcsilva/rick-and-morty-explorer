import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterDraft } from '../character';
import { CharacterForm } from '../character-form/character-form';
import { CharacterStore } from '../character-store';
import { createCharacter } from '../character-test-data';
import { CharacterEdit } from './character-edit';

const localCharacter = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
const draft: CharacterDraft = {
  name: 'Updated Rick',
  status: 'Alive',
  species: 'Human',
  gender: 'Male',
  type: '',
};

describe(CharacterEdit, () => {
  let findLocal: ReturnType<typeof vi.fn>;
  let updateCharacter: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    findLocal = vi.fn((id: number) => (id === localCharacter.id ? localCharacter : null));
    updateCharacter = vi.fn(() => ({ ...localCharacter, ...draft }));
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: CharacterStore, useValue: { findLocal, updateCharacter } },
        provideRouter([]),
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('updates only a local character and sends one success notification', async () => {
    let finishNavigation: (navigated: boolean) => void = () => undefined;
    navigate.mockImplementation(() => new Promise<boolean>(resolve => (finishNavigation = resolve)));
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    form.submitted.emit(draft);

    expect(updateCharacter).toHaveBeenCalledOnce();
    expect(updateCharacter).toHaveBeenCalledWith(localCharacter.id, draft);
    expect(snackBarOpen).toHaveBeenCalledWith(`“${draft.name}” foi atualizado.`, 'Fechar', {
      duration: 4500,
      panelClass: ['app-snackbar--success'],
    });
    expect(navigate).toHaveBeenCalledWith(['/characters', localCharacter.id]);

    finishNavigation(true);
    await fixture.whenStable();
  });

  it('keeps API and invalid characters read-only', async () => {
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', '1');

    await fixture.whenStable();

    expect(fixture.debugElement.query(By.directive(CharacterForm))).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('não pode ser editado');
    expect(updateCharacter).not.toHaveBeenCalled();
  });

  it('ignores a stale form submit after the route changes to a read-only character', async () => {
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    fixture.componentRef.setInput('id', '1');
    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(updateCharacter).not.toHaveBeenCalled();
    expect(snackBarOpen).not.toHaveBeenCalled();
  });

  it('shows persistence errors inline without a duplicate notification', async () => {
    updateCharacter.mockImplementation(() => {
      throw new Error('Storage indisponível.');
    });
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Storage indisponível.');
    expect(snackBarOpen).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('uses a stable message when persistence throws a non-Error value', async () => {
    updateCharacter.mockImplementation(() => {
      throw 'Storage rejected the operation';
    });
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Não foi possível salvar as alterações.');
    expect(snackBarOpen).not.toHaveBeenCalled();
  });

  it('returns to the current detail when editing is cancelled', async () => {
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.cancelled.emit();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith(['/characters', localCharacter.id]);
    expect(updateCharacter).not.toHaveBeenCalled();
  });
});
