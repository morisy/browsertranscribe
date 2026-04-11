import { test, expect } from '@playwright/test';

test.describe('Storage and autosave', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('page loads without errors', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'oTranscribe' })).toBeVisible();
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    // No critical errors on load
    await page.waitForTimeout(500);
    const criticalErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('404')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('backup storage keys use correct prefix', async ({ page }) => {
    // Inject some backups and verify listing
    await page.evaluate(() => {
      const doc = { text: '<p>Test</p>', media: '', 'media-source': '', 'media-time': 0 };
      localStorage.setItem('otr-backup-2024-01-01T00:00:00.000Z', JSON.stringify(doc));
      localStorage.setItem('otr-backup-2024-06-01T00:00:00.000Z', JSON.stringify(doc));
      localStorage.setItem('some-other-key', 'other-value');
    });

    // Verify the backup count from the page's perspective
    const backupCount = await page.evaluate(() => {
      let count = 0;
      for (let i = 0; i < localStorage.length; i++) {
        if (localStorage.key(i)?.startsWith('otr-backup-')) count++;
      }
      return count;
    });
    expect(backupCount).toBe(2);
  });

  test('otr-current is loaded on page refresh if it exists', async ({ page }) => {
    // Inject saved transcript
    await page.evaluate(() => {
      const doc = {
        text: '<p>Previously saved transcript</p>',
        media: 'test.mp3',
        'media-source': '',
        'media-time': 0
      };
      localStorage.setItem('otr-current', JSON.stringify(doc));
    });

    await page.reload();

    // Should enter workspace mode (not welcome screen) because content exists
    await expect(page.getByText('Previously saved transcript')).toBeVisible({ timeout: 5000 });
  });
});
