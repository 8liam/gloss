/** Minimal DOM builders. UI only; never imported by pure helpers or tests. */

export interface ElementProps {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
}

export type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: ElementProps = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  if (props.attrs) for (const [key, value] of Object.entries(props.attrs)) el.setAttribute(key, value);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  return el;
}

/** A button that is always type="button" so it never submits. */
export function button(label: string, className: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
  const el = h('button', { class: className, text: label, attrs: { type: 'button' } });
  el.addEventListener('click', onClick);
  return el;
}

/** Static, trusted SVG markup from a config file. Never pass user or save data here. */
export function staticSvg(markup: string, className = ''): HTMLSpanElement {
  const span = h('span', { class: `svg-icon ${className}`.trim(), attrs: { 'aria-hidden': 'true' } });
  span.innerHTML = markup;
  return span;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusFirst(root: HTMLElement): void {
  const target = root.querySelector<HTMLElement>('[data-autofocus]') ?? root.querySelector<HTMLElement>(FOCUSABLE);
  target?.focus({ preventScroll: true });
}

/**
 * Arrow-key roving focus for a vertical or horizontal list of buttons, as in
 * a menu. Tab still leaves the group normally.
 */
export function enableArrowNav(container: HTMLElement, selector: string, orientation: 'vertical' | 'horizontal' = 'vertical'): void {
  const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
  const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  container.addEventListener('keydown', (event) => {
    if (event.key !== prevKey && event.key !== nextKey && event.key !== 'Home' && event.key !== 'End') return;
    const items = Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((item) => !item.hasAttribute('disabled'));
    if (items.length === 0) return;
    const index = items.findIndex((item) => item === document.activeElement);
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else if (event.key === nextKey) next = (index + 1) % items.length;
    else next = (index - 1 + items.length) % items.length;
    event.preventDefault();
    items[next]?.focus();
  });
}

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
