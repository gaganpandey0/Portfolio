import { expect, test } from '@playwright/test';

test('portfolio renders its introduction and privacy controls', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Gagan Pandey/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /Explore selected work/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Privacy', exact: true })).toBeVisible();
});

test('unknown public route has a working home link', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await expect(page.getByRole('heading', { name: /Page not found/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /Return home/i })).toHaveAttribute('href', '/');
});
