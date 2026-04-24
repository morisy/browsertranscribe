import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHORT_MP3 = path.resolve(__dirname, '../tests/samples/Podcast Input #1 20221129 2052.mp3');

/** Load an MP3 into the app by setting the hidden file input directly. */
async function loadFile(page: Parameters<typeof test>[1] extends (args: { page: infer P }) => any ? P : never, filePath: string) {
  await page.locator('input[type="file"][accept]').setInputFiles(filePath, { force: true } as any);
}

// Typed helper
import type { Page } from '@playwright/test';
async function uploadFile(page: Page, filePath: string) {
  await page.locator('input[type="file"][accept]').setInputFiles(filePath);
}

test.describe('Audio playback', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('loading an MP3 file enters the workspace', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);
    await expect(page.getByRole('toolbar', { name: 'Playback controls' })).toBeVisible({
      timeout: 5000
    });
  });

  test('play button is enabled after loading file', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);
    const playBtn = page.getByRole('button', { name: 'Play', exact: true });
    await expect(playBtn).toBeVisible({ timeout: 5000 });
    await expect(playBtn).not.toBeDisabled();
  });

  test('audio element has a blob: src after file load', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);
    await expect(page.getByRole('toolbar')).toBeVisible({ timeout: 5000 });

    const hasBlobSrc = await page.evaluate(() => {
      const audio = document.querySelector('audio') as HTMLAudioElement;
      return audio?.src?.startsWith('blob:') ?? false;
    });
    expect(hasBlobSrc).toBe(true);
  });

  test('clicking play changes button to Pause', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);

    // Wait for audio metadata to load (readyState >= HAVE_METADATA = 1)
    await page.waitForFunction(
      () => {
        const a = document.querySelector('audio') as HTMLAudioElement;
        return a && a.readyState >= 1;
      },
      { timeout: 10000 }
    );

    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible({ timeout: 5000 });
  });

  test('ESC keyboard shortcut toggles play/pause', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);

    await page.waitForFunction(
      () => {
        const a = document.querySelector('audio') as HTMLAudioElement;
        return a && a.readyState >= 1;
      },
      { timeout: 10000 }
    );

    // ESC should play
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible({ timeout: 5000 });

    // ESC again should pause
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible({ timeout: 5000 });
  });

  test('time display updates after starting playback', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);

    await page.waitForFunction(
      () => {
        const a = document.querySelector('audio') as HTMLAudioElement;
        return a && a.readyState >= 1;
      },
      { timeout: 10000 }
    );

    // Initial time should be 0:00
    await expect(page.getByLabel('Current time')).toHaveText('0:00');

    await page.getByRole('button', { name: 'Play', exact: true }).click();

    // Wait up to 5s for time to advance beyond 0:00
    await page.waitForFunction(
      () => document.querySelector('[aria-label="Current time"]')?.textContent !== '0:00',
      { timeout: 5000 }
    );

    const timeText = await page.getByLabel('Current time').textContent();
    expect(timeText).not.toBe('0:00');
  });

  test('text formatting Bold button works', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);
    await expect(page.getByRole('toolbar')).toBeVisible({ timeout: 5000 });

    // Bold should be enabled once editor is mounted
    const boldBtn = page.getByRole('button', { name: 'Bold' });
    await expect(boldBtn).not.toBeDisabled({ timeout: 5000 });

    // Click into editor and type
    await page.click('.editor__content');
    await page.keyboard.type('Hello');
    await page.keyboard.press('Control+a');
    await boldBtn.click();

    const hasStrong = await page.evaluate(() => {
      return document.querySelector('.editor__content')?.innerHTML.includes('<strong>') ?? false;
    });
    expect(hasStrong).toBe(true);
  });

  test('file name shown in sidebar after loading', async ({ page }) => {
    await uploadFile(page, SHORT_MP3);
    await expect(page.getByText('Podcast Input #1 20221129 2052.mp3')).toBeVisible({
      timeout: 5000
    });
  });
});
