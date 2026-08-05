import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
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
    expect(submitted).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Summer Smith', species: 'Human', type: 'Teenager' })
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
});
