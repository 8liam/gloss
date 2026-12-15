import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CAPTURE_IGNORED_CODES } from '../../../src/components/settings/settings.config';
import { trapTarget } from '../../../src/components/shared/dom';

const COMPONENTS = join(import.meta.dirname, '../../../src/components');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('trapTarget', () => {
  const items = ['a', 'b', 'c'];
  it('wraps forwards from the last item and backwards from the first', () => {
    expect(trapTarget(items, 'c', false)).toBe('a');
    expect(trapTarget(items, 'a', true)).toBe('c');
  });
  it('lets the browser move focus in the middle', () => {
    expect(trapTarget(items, 'b', false)).toBeNull();
    expect(trapTarget(items, 'b', true)).toBeNull();
  });
  it('pulls focus in from outside the window', () => {
    expect(trapTarget(items, 'x', false)).toBe('a');
    expect(trapTarget(items, null, true)).toBe('c');
  });
  it('does nothing without focusable items', () => {
    expect(trapTarget([], null, false)).toBeNull();
  });
});

describe('keybind capture', () => {
  it('ignores modifier-only codes and Tab', () => {
    for (const code of ['ShiftLeft', 'ControlRight', 'AltLeft', 'MetaLeft', 'Tab']) expect(CAPTURE_IGNORED_CODES).toContain(code);
    expect(CAPTURE_IGNORED_CODES).not.toContain('Escape');
    expect(CAPTURE_IGNORED_CODES).not.toContain('Space');
  });
});

describe('staticSvg guard', () => {
  const sources = walk(COMPONENTS).filter((f) => f.endsWith('.ts') && !f.endsWith('shared/dom.ts'));
  const configExports = new Set(
    sources
      .filter((f) => f.endsWith('.config.ts'))
      .flatMap((f) => Array.from(readFileSync(f, 'utf8').matchAll(/export const ([A-Z][A-Z0-9_]*)\b/g), (m) => m[1])),
  );
  const calls = sources.flatMap((file) =>
    Array.from(readFileSync(file, 'utf8').matchAll(/staticSvg\(\s*([^,)]+)/g), (m) => ({ file: relative(COMPONENTS, file), arg: (m[1] ?? '').trim() })),
  );

  it('has call sites to check', () => {
    expect(calls.length).toBeGreaterThan(0);
  });
  it('only passes UPPER_SNAKE constants that a *.config.ts exports', () => {
    for (const { file, arg } of calls) {
      expect(arg, `${file}: staticSvg arg`).toMatch(/^[A-Z][A-Z0-9_]*$/);
      expect(configExports.has(arg), `${file}: ${arg} must be exported from a *.config.ts`).toBe(true);
    }
  });
});

describe('motion and flash guards', () => {
  const theme = readFileSync(join(COMPONENTS, 'shared/theme.css'), 'utf8');
  it('turns animations off for reduced motion and photosensitive mode', () => {
    expect(theme).toMatch(/\.gloss-ui\.ui-reduce-motion \*[\s\S]*animation: none !important/);
    expect(theme).toMatch(/\.gloss-ui\.ui-photosensitive \*[\s\S]*animation: none !important/);
    expect(theme).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/);
  });
});
