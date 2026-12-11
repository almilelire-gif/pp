import { expect, test } from '@playwright/test';
import { signInDemo, watchErrors } from './helpers';

test('apuntar parte de una jornada, guardarla y retomarla', async ({ page }) => {
  const noErrors = watchErrors(page);
  await signInDemo(page);
  await page.goto('/jornada');
  const pairs = page.locator('.mday__scores');
  await expect(pairs.first()).toBeVisible();
  for (let i = 0; i < 2; i++) await pairs.nth(i).locator('label').first().click();

  await page.getByRole('button', { name: /^Guardar 2/ }).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /^Guardar 2/ }).click();
  await expect(page).toHaveURL(/clasificacion/);

  await page.goto('/jornada');
  await expect(page.locator('.mday__pair.is-saved')).toHaveCount(2);
  noErrors();
});

test('administración: aprobar una solicitud de acceso', async ({ page }) => {
  const noErrors = watchErrors(page);
  await signInDemo(page);
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Aprobar' }).first().click();
  await expect(page.getByText('No hay solicitudes pendientes')).toBeVisible();
  await page.getByRole('tab', { name: 'Miembros' }).click();
  await expect(page.locator('.admin-item')).not.toHaveCount(0);
  noErrors();
});
