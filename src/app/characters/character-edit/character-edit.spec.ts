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
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', String(localCharacter.id));
    fixture.detectChanges();
    const form = fixture.debugElement.query(By.directive(CharacterForm)).componentInstance as CharacterForm;

    form.submitted.emit(draft);
    await fixture.whenStable();

    expect(updateCharacter).toHaveBeenCalledOnce();
    expect(updateCharacter).toHaveBeenCalledWith(localCharacter.id, draft);
    expect(snackBarOpen).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/characters', localCharacter.id]);
  });

  it('keeps API and invalid characters read-only', () => {
    const fixture = TestBed.createComponent(CharacterEdit);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(CharacterForm))).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('não pode ser editado');
    expect(updateCharacter).not.toHaveBeenCalled();
  });
});
