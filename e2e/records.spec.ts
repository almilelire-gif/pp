/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, watchErrors } from './helpers';

test('los récords salen de los combates y enlazan a las fichas', async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto('/records');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Récords');
  const board = page.locator('.record-board');
  await expect(board.getByRole('heading', { name: /Mejores marcas/ })).toBeVisible();
  await expect(board.locator('.record-row').first()).toContainText('Racha más larga');
  await expect(page.locator('.records__totals')).toContainText('combates');
  await expect(page.locator('.champions__item').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  // El que tiene la racha más larga enlaza a su ficha.
  await board.locator('.record-row__who a').first().click();
  await expect(page).toHaveURL(/\/entrenadores\//);
  noErrors();
});
