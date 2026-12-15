/** A KeyboardEvent.code as a short label for prompts: KeyE -> E, Digit1 -> 1, Space -> Space. */
export function keyLabel(code: string): string {
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  return code;
}
