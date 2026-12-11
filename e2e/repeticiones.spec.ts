/// <reference lib="dom" />
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, signInDemo, watchErrors } from './helpers';

// Showdown no se toca en las pruebas: se sirve una partida de ejemplo.
const LOG = readFileSync(new URL('../src/lib/__fixtures__/replay-gen9ou.log', import.meta.url), 'utf8');

test('las repeticiones de Showdown rellenan los equipos y se resumen en la ficha', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await context.route('https://replay.pokemonshowdown.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ log: LOG }) }),
  );
  const noErrors = watchErrors(page);
  await signInDemo(page);
  await page.goto('/combates');
  await page.locator('.match-row').first().click();
  await page.getByRole('button', { name: 'Editar combate' }).click();

  const form = page.locator('#match-edit-form');
  await form.locator('.replay-field textarea').fill('https://replay.pokemonshowdown.com/gen9ou-1');
  await form.getByRole('button', { name: 'Leer la repetición' }).click();
  await expect(form.locator('.replay-field__result')).toContainText('gana EntrenadorRojo en 11 turnos');
  const teams = await form.locator('.match-form__side textarea').evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value));
  expect(teams.join(' | ')).toContain('Garchomp, Rotom-Wash');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  const replays = page.locator('.replays');
  await expect(replays.locator('.replay-card')).toContainText('Gengar de');
  await expect(replays.locator('.replay-card')).toContainText('3 debilitados');
  await replays.getByRole('button', { name: 'Copiar para analizar con IA' }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('|move|p1a: Gengar|Shadow Ball');
  expect(copied).not.toContain('suerte!');
  await expectNoHorizontalScroll(page);
  noErrors();
});
