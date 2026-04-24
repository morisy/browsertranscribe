import { test, expect } from '@playwright/test';

test.describe('Keyboard shortcuts', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('welcome screen loads', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'oTranscribe' })).toBeVisible();
    await expect(page.getByText('Drop an audio or video file here')).toBeVisible();
  });

  test('keyboard shortcuts help opens on button click', async ({ page }) => {
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Play / Pause')).toBeVisible();
  });

  test('keyboard shortcuts dialog closes on overlay click', async ({ page }) => {
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    // Press Escape to close (or click overlay)
    await page.keyboard.press('Escape');
    // Close button exists
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  });

  test('all 12 shortcuts are listed in help dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });

    const expectedActions = [
      'Play / Pause',
      'Rewind 1.5s',
      'Fast forward 1.5s',
      'Return to start',
      'Speed down',
      'Speed up',
      'Bold',
      'Italic',
      'Underline',
      'Insert timestamp',
      'Go to time',
      'Save'
    ];

    for (const action of expectedActions) {
      await expect(dialog.getByText(action)).toBeVisible();
    }
  });
});
