export function drawSuggestions<T>(groups: readonly (readonly T[])[], random = Math.random): T[] {
  const suggestions: T[] = [];
  const remaining: T[] = [];
  for (const group of groups) {
    if (group.length === 0) continue;
    const pool = [...group];
    const [item] = pool.splice(Math.floor(random() * pool.length), 1);
    suggestions.push(item);
    if (suggestions.length === 4) return suggestions;
    remaining.push(...pool);
  }
  while (suggestions.length < 4 && remaining.length > 0) {
    const [item] = remaining.splice(Math.floor(random() * remaining.length), 1);
    suggestions.push(item);
  }
  return suggestions;
}
