import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Export functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());

    // Inject a saved transcript to enter workspace mode
    await page.evaluate(() => {
      const doc = {
        text: '<p>Hello <strong>world</strong></p>',
        media: 'test.mp3',
        'media-source': '',
        'media-time': 10.5
      };
      localStorage.setItem('otr-current', JSON.stringify(doc));
    });
    await page.reload();
  });

  test('export actions are visible in the right rail', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Save as .otr' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export as plain text' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export as Markdown' })).toBeVisible();
  });

  test('.otr download produces valid JSON with correct schema', async ({ page }) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save as .otr' }).click()
    ]);

    const content = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of content) {
      chunks.push(Buffer.from(chunk));
    }
    const json = Buffer.concat(chunks).toString('utf-8');
    const parsed = JSON.parse(json);

    expect(parsed).toHaveProperty('text');
    expect(parsed).toHaveProperty('media');
    expect(parsed).toHaveProperty('media-source');
    expect(parsed).toHaveProperty('media-time');
    expect(typeof parsed['media-time']).toBe('number');
    expect(parsed.text).toContain('Hello');
  });

  test('.txt download strips HTML tags', async ({ page }) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export as plain text' }).click()
    ]);

    const content = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of content) {
      chunks.push(Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString('utf-8');

    expect(text).toContain('Hello world');
    expect(text).not.toContain('<p>');
    expect(text).not.toContain('<strong>');
  });
});
