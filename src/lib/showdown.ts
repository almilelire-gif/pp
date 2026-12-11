/**
 * Saca los Pokémon de un equipo exportado desde Showdown. Cada bloque empieza con
 * una línea como estas:
 *   Garchomp @ Choice Scarf
 *   Chompy (Garchomp) (M) @ Life Orb
 *   Rotom-Wash
 * Si lo pegado no parece un export (p. ej. "Garchomp, Rotom"), se separa por comas.
 */
export function parseTeam(text: string, max = 6): string[] {
  const clean = text.replace(/\r/g, '').trim();
  if (!clean) return [];
  const looksLikeExport = /@|\n\s*(Ability|Habilidad|EVs|IVs|Tera Type|- )/i.test(clean);
  if (!looksLikeExport) {
    return clean.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, max);
  }
  const names: string[] = [];
  for (const block of clean.split(/\n\s*\n/)) {
    const first = block.split('\n')[0]?.trim();
    if (!first) continue;
    let head = first.split('@')[0].trim();
    head = head.replace(/\((M|F)\)\s*$/i, '').trim();
    const inner = /\(([^()]+)\)\s*$/.exec(head);
    const species = inner ? inner[1].trim() : head;
    if (species) names.push(species);
  }
  return names.slice(0, max);
}
