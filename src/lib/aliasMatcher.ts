/**
 * Match a name string against Person rows using exact name, alias, or ILIKE.
 */

export interface PersonRow {
  id: string;
  name: string;
  aliases: string[];
}

function normalise(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Returns all persons from the list that match name (exact or alias or substring). */
export function matchPersons(name: string | null, persons: PersonRow[]): PersonRow[] {
  if (!name) return [];
  const q = normalise(name);
  return persons.filter((p) => {
    if (normalise(p.name) === q) return true;
    if (p.aliases.some((a) => normalise(a) === q)) return true;
    // Contains match (e.g. "Ramesh anna" → "ramesh anna" contains "ramesh")
    if (normalise(p.name).includes(q) || q.includes(normalise(p.name))) return true;
    if (p.aliases.some((a) => normalise(a).includes(q) || q.includes(normalise(a)))) return true;
    return false;
  });
}

/** Build a Prisma-compatible ILIKE-style filter fragment for person matching. */
export function personFilter(name: string): {
  OR: Array<{ name: { contains: string; mode: "insensitive" } } | { aliases: { has: string } }>;
} {
  return {
    OR: [
      { name: { contains: name, mode: "insensitive" as const } },
      { aliases: { has: name } },
    ],
  };
}
