import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, signInDemo, watchErrors } from './helpers';

test('el historial busca y abre el detalle de un combate', async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto('/combates');
  const rows = page.locator('.match-row');
  await expect(rows.first()).toBeVisible();

  await page.getByRole('searchbox').fill('Final');
  await expect(page).toHaveURL(/q=Final/);
  await expect(rows.first()).toContainText('Final');

  await rows.first().click();
  await expect(page.locator('.match-detail__score')).toBeVisible();
  await expectNoHorizontalScroll(page);
  noErrors();
});

test('corregir un resultado valida el marcador de una liga por partidas', async ({ page }) => {
  const noErrors = watchErrors(page);
  await signInDemo(page);
  await page.goto('/combates');
  await page.locator('.match-row').first().click();
  await page.getByRole('button', { name: 'Corregir resultado' }).click();

  const scores = page.locator('dialog[open] .field__control--score');
  await scores.nth(0).fill('2');
  await scores.nth(1).fill('0');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('dialog[open] [role=alert]')).toBeVisible();

  await scores.nth(0).fill('0');
  await scores.nth(1).fill('3');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('.match-detail__score')).toHaveAttribute('aria-label', /0.*3/);
  noErrors();
});

test('la clasificación cabe en la pantalla sin scroll horizontal', async ({ page }) => {
  await page.goto('/clasificacion');
  await expect(page.locator('.league-table').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.goto('/clasificacion?torneo=historico');
  await expect(page.locator('.league-table').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});
