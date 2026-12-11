/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, watchErrors } from './helpers';

test('la portada carga con la consola, el torneo y la historia', async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Nuestra liga Pokémon');
  await expect(page.locator('.handheld .lcd__stage')).toBeVisible();
  await expect(page.locator('#torneo')).toBeVisible();
  // La estantería tiene una caja por torneo, y cada una lleva a su ficha.
  await expect(page.locator('#torneo .shelf__link').first()).toHaveAttribute('href', /\/torneos\//);
  await page.locator('#historia').scrollIntoViewIfNeeded();
  await expect(page.locator('#historia .palmares-home li').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  noErrors();
});

test('el mapa del torneo cambia de vista y muestra la ficha del nodo', async ({ page }) => {
  await page.goto('/');
  await page.locator('#torneo .shelf__link').first().click();
  await expect(page).toHaveURL(/\/torneos\//);
  const graph = page.locator('.graph').first();
  await graph.scrollIntoViewIfNeeded();
  await graph.getByRole('tab', { name: 'Formato' }).click();
  await graph.locator('.gnode--rule').first().click();
  await expect(graph.locator('.graph__detail .detail__kicker')).toContainText('Regla');
  await graph.getByRole('tab', { name: 'Temporada' }).click();
  await expect(graph.locator('.gnode--edition')).not.toHaveCount(0);
});

test('con movimiento reducido no quedan animaciones en marcha', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('.handheld')).toBeVisible();
  await page.waitForTimeout(600);
  const running = await page.evaluate(() =>
    document.getAnimations().filter((a: Animation) => a.playState === 'running' && (a.effect?.getTiming().iterations ?? 1) === Infinity).length,
  );
  expect(running, 'animaciones infinitas activas').toBe(0);
  await ctx.close();
});
