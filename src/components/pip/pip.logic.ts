import { escalatingLine } from '../shared/ui-format';
import { PIP_BUBBLE_MS, PIP_LINES, PIP_MS_PER_CHAR } from './pip.config';
import type { PipTopic } from './pip.types';

/** The nth line for a topic, escalating and then repeating the last one. Pure. */
export function pipLine(topic: PipTopic, count: number): string {
  return escalatingLine<string>(PIP_LINES[topic], count, '');
}

/** How long a line stays in the bubble. */
export function pipDuration(text: string): number {
  return PIP_BUBBLE_MS + text.length * PIP_MS_PER_CHAR;
}
