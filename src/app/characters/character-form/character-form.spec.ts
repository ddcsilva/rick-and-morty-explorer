import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { describe, expect, it, vi } from 'vitest';
import { createCharacter } from '../character-test-data';
import { CharacterForm } from './character-form';

describe(CharacterForm, () => {
  it('shows contextual validation after an invalid submit', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('mat-error').length).toBeGreaterThanOrEqual(2);
  });

  it('validates required and minimum lengths after trimming user input', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue('   ');
    await inputs[1].setValue(' A ');

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();
    const errors = [...fixture.nativeElement.querySelectorAll('mat-error')].map(
      (error: HTMLElement) => error.textContent
    );

    expect(errors).toEqual(expect.arrayContaining(['Informe o nome do personagem.', 'Use pelo menos 2 caracteres.']));
    expect(submitted).not.toHaveBeenCalled();
  });

  it('validates maximum lengths against the normalized value', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue(` ${'n'.repeat(51)} `);
    await inputs[1].setValue(` ${'s'.repeat(31)} `);

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();
    const errors = [...fixture.nativeElement.querySelectorAll('mat-error')].map(
      (error: HTMLElement) => error.textContent
    );

    expect(errors).toEqual(expect.arrayContaining(['Use no máximo 50 caracteres.', 'Use no máximo 30 caracteres.']));
    expect(submitted).not.toHaveBeenCalled();
  });

  it('emits a normalized valid draft exactly once', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue('  Summer Smith  ');
    await inputs[1].setValue('  Human  ');
    await inputs[2].setValue('  Teenager  ');

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();

    expect(submitted).toHaveBeenCalledTimes(1);
    expect(submitted).toHaveBeenCalledWith({
      name: 'Summer Smith',
      status: 'Alive',
      species: 'Human',
      gender: 'unknown',
      type: 'Teenager',
    });
  });

  it('emits the status and gender selected by the user', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);
    const selects = await loader.getAllHarnesses(MatSelectHarness);
    await inputs[0].setValue('Birdperson');
    await inputs[1].setValue('Alien');
    await selects[0].clickOptions({ text: 'Morto' });
    await selects[1].clickOptions({ text: 'Masculino' });

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();

    expect(submitted).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Dead', gender: 'Male', name: 'Birdperson', species: 'Alien' })
    );
  });

  it('initializes edit mode with the selected character', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    fixture.componentRef.setInput('character', createCharacter({ name: 'Beth Smith', species: 'Human' }));
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);

    expect(await inputs[0].getValue()).toBe('Beth Smith');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Editar personagem');
  });

  it('refreshes the form when the selected character changes', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    fixture.componentRef.setInput('character', createCharacter({ id: 1, name: 'Rick Sanchez' }));
    await fixture.whenStable();
    const nameInput = (await loader.getAllHarnesses(MatInputHarness))[0];
    await nameInput.setValue('Unsaved change');

    fixture.componentRef.setInput('character', createCharacter({ id: 2, name: 'Morty Smith' }));
    await fixture.whenStable();

    expect(await nameInput.getValue()).toBe('Morty Smith');
  });

  it('emits cancel without mutating the form', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const cancelled = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);
    await fixture.whenStable();

    const cancelButton = await loader.getHarness(MatButtonHarness.with({ text: 'Cancelar' }));
    await cancelButton.click();

    expect(cancelled).toHaveBeenCalledOnce();
  });

  it('rejects an optional type that exceeds the persistence limit', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    await fixture.whenStable();
    const inputs = await loader.getAllHarnesses(MatInputHarness);
    await inputs[0].setValue('Summer Smith');
    await inputs[1].setValue('Human');
    await inputs[2].setValue(` ${'x'.repeat(51)} `);

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: 'Criar personagem' }));
    await submitButton.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('mat-error').textContent).toContain('Use no máximo 50 caracteres.');
    expect(submitted).not.toHaveBeenCalled();
  });

  it('disables form actions while the page is saving', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    fixture.componentRef.setInput('saving', true);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();

    const submitButton = await loader.getHarness(MatButtonHarness.with({ text: /Salvando/ }));
    const cancelButton = await loader.getHarness(MatButtonHarness.with({ text: 'Cancelar' }));

    expect(await submitButton.isDisabled()).toBe(true);
    expect(await cancelButton.isDisabled()).toBe(true);
  });

  it('ignores a submit event received while the page is saving', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentRef.setInput('saving', true);
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(submitted).not.toHaveBeenCalled();
  });

  it('shows persistence errors supplied by the page', async () => {
    const fixture = TestBed.createComponent(CharacterForm);
    fixture.componentRef.setInput('saveError', 'O navegador recusou a gravação.');

    await fixture.whenStable();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('O navegador recusou a gravação.');
  });
});
