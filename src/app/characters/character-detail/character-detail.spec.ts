import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Character } from '../character';
import { CharacterStore } from '../character-store';
import { createCharacter } from '../character-test-data';
import { DeleteConfirmationDialog } from '../delete-confirmation-dialog/delete-confirmation-dialog';
import { CharacterDetail } from './character-detail';

describe(CharacterDetail, () => {
  const selectedCharacter = signal<Character | null>(null);
  const selectedIsLocal = signal(false);
  const selectedError = signal<string | null>(null);
  const selectedLoading = signal(false);
  let selectCharacter: ReturnType<typeof vi.fn>;
  let retrySelected: ReturnType<typeof vi.fn>;
  let deleteCharacter: ReturnType<typeof vi.fn>;
  let dialogOpen: ReturnType<typeof vi.fn>;
  let snackBarOpen: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    selectedCharacter.set(null);
    selectedIsLocal.set(false);
    selectedError.set(null);
    selectedLoading.set(false);
    selectCharacter = vi.fn();
    retrySelected = vi.fn();
    deleteCharacter = vi.fn(() => true);
    dialogOpen = vi.fn();
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CharacterStore,
          useValue: {
            selectedCharacter,
            selectedIsLocal,
            selectedError,
            selectedLoading,
            selectCharacter,
            retrySelected,
            deleteCharacter,
          },
        },
        { provide: MatDialog, useValue: { open: dialogOpen } },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
        provideRouter([]),
      ],
    });
    TestBed.overrideProvider(MatDialog, { useValue: { open: dialogOpen } });
    TestBed.overrideProvider(MatSnackBar, { useValue: { open: snackBarOpen } });
    TestBed.overrideComponent(CharacterDetail, {
      add: {
        providers: [
          { provide: MatDialog, useValue: { open: dialogOpen } },
          { provide: MatSnackBar, useValue: { open: snackBarOpen } },
        ],
      },
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('rejects an invalid route id and does not offer a meaningless retry', async () => {
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', 'not-a-number');

    await fixture.whenStable();

    expect(Number.isNaN(selectCharacter.mock.calls[0][0])).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'O identificador informado é inválido.'
    );
    expect(fixture.nativeElement.textContent).not.toContain('Tentar novamente');
  });

  it.each([true, false])('announces loading while the character is unresolved (request loading: %s)', async loading => {
    selectedLoading.set(loading);
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', '1');

    await fixture.whenStable();

    expect(selectCharacter).toHaveBeenCalledWith(1);
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Carregando personagem');
  });

  it('shows a recoverable request error and delegates retry to the store', async () => {
    selectedError.set('A API não respondeu.');
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', '1');
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const retryButton = await loader.getHarness(MatButtonHarness.with({ text: 'Tentar novamente' }));
    await retryButton.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('A API não respondeu.');
    expect(retrySelected).toHaveBeenCalledOnce();
  });

  it('renders API data as read-only and falls back to initials if its image breaks', async () => {
    selectedCharacter.set(
      createCharacter({
        name: 'Bird Person',
        status: 'Dead',
        species: 'Alien',
        gender: 'Genderless',
        type: 'Bird-Person',
        episode: ['episode-1', 'episode-2'],
      })
    );
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    image.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Bird Person');
    expect(fixture.nativeElement.textContent).toContain('Morto');
    expect(fixture.nativeElement.textContent).toContain('Alienígena');
    expect(fixture.nativeElement.textContent).toContain('Sem gênero');
    expect(fixture.nativeElement.textContent).toContain('Bird-Person');
    expect(fixture.nativeElement.textContent).toContain('somente leitura');
    expect(fixture.nativeElement.querySelector('.character-detail__image-fallback').textContent.trim()).toBe('BP');
    expect(fixture.nativeElement.textContent).not.toContain('Editar');
    expect(fixture.nativeElement.textContent).not.toContain('Excluir');
  });

  it('keeps a local character when deletion is cancelled', async () => {
    const character = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    selectedCharacter.set(character);
    selectedIsLocal.set(true);
    dialogOpen.mockReturnValue({ afterClosed: () => of(false) });
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', String(character.id));
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const deleteButton = await loader.getHarness(MatButtonHarness.with({ text: /Excluir/ }));
    await deleteButton.click();
    await fixture.whenStable();

    expect(dialogOpen).toHaveBeenCalledWith(
      DeleteConfirmationDialog,
      expect.objectContaining({
        data: { characterName: character.name },
        role: 'alertdialog',
        restoreFocus: true,
      })
    );
    expect(deleteCharacter).not.toHaveBeenCalled();
    expect(snackBarOpen).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('deletes a confirmed local character and returns to the list', async () => {
    const character = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    selectedCharacter.set(character);
    selectedIsLocal.set(true);
    dialogOpen.mockReturnValue({ afterClosed: () => of(true) });
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', String(character.id));
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const deleteButton = await loader.getHarness(MatButtonHarness.with({ text: /Excluir/ }));
    await deleteButton.click();
    await fixture.whenStable();

    expect(deleteCharacter).toHaveBeenCalledWith(character.id);
    expect(snackBarOpen).toHaveBeenCalledWith(`“${character.name}” foi excluído.`, 'Fechar', {
      duration: 4500,
      panelClass: ['app-snackbar--success'],
    });
    expect(navigate).toHaveBeenCalledWith(['/characters']);
  });

  it('reports a confirmed deletion that can no longer be completed', async () => {
    const character = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    selectedCharacter.set(character);
    selectedIsLocal.set(true);
    deleteCharacter.mockReturnValue(false);
    dialogOpen.mockReturnValue({ afterClosed: () => of(true) });
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', String(character.id));
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const deleteButton = await loader.getHarness(MatButtonHarness.with({ text: /Excluir/ }));
    await deleteButton.click();
    await fixture.whenStable();

    expect(snackBarOpen).toHaveBeenCalledWith('Não foi possível excluir o personagem.', 'Fechar', {
      duration: 4500,
      panelClass: ['app-snackbar--error'],
    });
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    [new Error('Recarregue a página.'), 'Recarregue a página.'],
    [null, 'Não foi possível excluir o personagem.'],
  ])('keeps the detail open and reports a storage failure (%s)', async (error, message) => {
    selectedCharacter.set(createCharacter({ id: 10_001 }));
    selectedIsLocal.set(true);
    deleteCharacter.mockImplementation(() => {
      throw error;
    });
    dialogOpen.mockReturnValue({ afterClosed: () => of(true) });
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', '10001');
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.character-detail__delete-button').click();
    await fixture.whenStable();
    expect(snackBarOpen).toHaveBeenCalledWith(message, 'Fechar', expect.anything());
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not open the dialog from a stale local-only action', async () => {
    const character = createCharacter({ id: 10_001, name: 'Local Rick', image: '' });
    selectedCharacter.set(character);
    selectedIsLocal.set(true);
    const fixture = TestBed.createComponent(CharacterDetail);
    fixture.componentRef.setInput('id', String(character.id));
    await fixture.whenStable();
    let deleteButton = fixture.nativeElement.querySelector('.character-detail__delete-button') as HTMLButtonElement;

    selectedCharacter.set(null);
    deleteButton.click();
    await fixture.whenStable();

    selectedCharacter.set(character);
    selectedIsLocal.set(true);
    await fixture.whenStable();
    deleteButton = fixture.nativeElement.querySelector('.character-detail__delete-button') as HTMLButtonElement;
    selectedIsLocal.set(false);
    deleteButton.click();
    await fixture.whenStable();

    expect(dialogOpen).not.toHaveBeenCalled();
    expect(deleteCharacter).not.toHaveBeenCalled();
  });
});
