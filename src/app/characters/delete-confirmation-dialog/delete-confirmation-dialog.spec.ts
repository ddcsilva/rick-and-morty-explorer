import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteConfirmationDialog } from './delete-confirmation-dialog';

@Component({ template: '' })
class DialogTestHost {}

describe(DeleteConfirmationDialog, () => {
  let dialog: MatDialog;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MatDialogModule] });
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
    vi.restoreAllMocks();
  });

  it('describes the irreversible action and starts with focus on cancel', async () => {
    // jsdom has no layout, so the CDK needs non-zero dimensions to recognize focusable controls.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(44);
    const fixture = TestBed.createComponent(DialogTestHost);
    const rootLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialogRef = dialog.open(DeleteConfirmationDialog, {
      data: { characterName: 'Local Rick' },
      role: 'alertdialog',
      ariaLabelledBy: 'delete-dialog-title',
      ariaDescribedBy: 'delete-dialog-description delete-dialog-warning',
      delayFocusTrap: false,
    });
    const closed = firstValueFrom(dialogRef.afterClosed());
    await fixture.whenStable();

    const dialogHarness = await rootLoader.getHarness(MatDialogHarness);
    const cancelButton = await dialogHarness.getHarness(MatButtonHarness.with({ text: 'Cancelar' }));
    expect(await dialogHarness.getRole()).toBe('alertdialog');
    expect(await dialogHarness.getTitleText()).toBe('Excluir personagem?');
    expect(await dialogHarness.getText()).toContain('Local Rick');
    expect(await dialogHarness.getContentText()).toContain('Essa ação não pode ser desfeita.');
    expect(await dialogHarness.getAriaLabelledby()).toBe('delete-dialog-title');
    expect(await dialogHarness.getAriaDescribedby()).toBe('delete-dialog-description delete-dialog-warning');
    expect(await cancelButton.isFocused()).toBe(true);

    await cancelButton.click();

    await expect(closed).resolves.toBe(false);
  });

  it('returns an explicit confirmation from the destructive action', async () => {
    const fixture = TestBed.createComponent(DialogTestHost);
    const rootLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialogRef = dialog.open(DeleteConfirmationDialog, { data: { characterName: 'Local Rick' } });
    const closed = firstValueFrom(dialogRef.afterClosed());
    await fixture.whenStable();

    const dialogHarness = await rootLoader.getHarness(MatDialogHarness);
    const deleteButton = await dialogHarness.getHarness(MatButtonHarness.with({ text: /Excluir/ }));
    await deleteButton.click();

    await expect(closed).resolves.toBe(true);
  });
});
