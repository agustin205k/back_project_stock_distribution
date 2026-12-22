/** Escapa los símbolos que una expresión regular interpretaría, como los paréntesis. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
