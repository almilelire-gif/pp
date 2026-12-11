/// <reference lib="dom" />
import { expect, type Page } from '@playwright/test';

/** Falla la prueba si la página escribe errores en la consola. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return () => expect(errors, 'errores en la consola').toEqual([]);
}

/** Entra con una cuenta de ejemplo (en demo todas administran). */
export async function signInDemo(page: Page, name = /Marta/) {
  await page.goto('/entrar');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name }).click();
  // Al entrar, la página de acceso redirige sola.
  await expect(page).not.toHaveURL(/\/entrar/);
}

/** Sin scroll horizontal: nada se sale del ancho de la pantalla. */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'píxeles que sobresalen en horizontal').toBeLessThanOrEqual(0);
}
