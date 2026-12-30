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

test('desde la página de un torneo abierto se apuntan sus resultados', async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto('/torneos/copa-costa');
  await expect(page.getByRole('heading', { name: 'Copa Costa', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Apuntar resultados' })).toHaveCount(0);

  await signInDemo(page);
  await page.goto('/torneos/copa-costa');
  await page.getByRole('link', { name: 'Apuntar resultados' }).click();
  await expect(page).toHaveURL(/\/jornada\?torneo=copa-costa/);
  await expect(page.locator('.mday__scores').first()).toBeVisible();

  // En un torneo terminado ya no se apunta nada.
  await page.goto('/torneos/copa-ruta-1');
  await expect(page.getByRole('heading', { name: 'Copa Ruta 1', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Apuntar (resultados|la primera jornada)$/ })).toHaveCount(0);
  noErrors();
});
