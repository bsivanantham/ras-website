// Stored (admin/bot-added) items show above the built-in lists, newest first. Built-in items always stay.
export function storedFirst<S, B>(
  stored: S[] | null | undefined,
  builtIn: B[],
  toItem: (s: S) => B,
  timeOf: (s: S) => string,
): B[] {
  const newestFirst = [...(stored ?? [])].sort((a, b) => timeOf(b).localeCompare(timeOf(a)));
  return [...newestFirst.map(toItem), ...builtIn];
}

export function visibleTo<S extends { access: "public" | "member" }>(
  items: S[] | null | undefined,
  isLoggedIn: boolean,
): S[] {
  return (items ?? []).filter((i) => isLoggedIn || i.access === "public");
}
