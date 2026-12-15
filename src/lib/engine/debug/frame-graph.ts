import { FRAME_GRAPH_CONFIG as G } from './debug.config';

export interface FrameGraph {
  push(frameMs: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

/** Frame-time graph overlay (dev builds). A small 2D canvas in the corner. */
export function createFrameGraph(parent: HTMLElement): FrameGraph {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = G.width * dpr;
  canvas.height = G.height * dpr;
  Object.assign(canvas.style, {
    position: 'fixed',
    left: '8px',
    top: '8px',
    width: `${G.width}px`,
    height: `${G.height}px`,
    pointerEvents: 'none',
    zIndex: G.zIndex,
    borderRadius: '6px',
  });
  canvas.dataset['glossFrameGraph'] = '';
  parent.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const samples = new Float32Array(G.samples);
  let head = 0;
  let visible = true;

  const draw = (): void => {
    if (!ctx || !visible) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = G.background;
    ctx.fillRect(0, 0, G.width, G.height);
    ctx.strokeStyle = G.budget;
    ctx.lineWidth = 1;
    for (const b of G.budgets) {
      const y = G.height - (b / G.maxMs) * G.height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(G.width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = G.line;
    ctx.beginPath();
    let sum = 0;
    for (let i = 0; i < G.samples; i++) {
      const v = samples[(head + i) % G.samples] ?? 0;
      sum += v;
      const x = (i / (G.samples - 1)) * G.width;
      const y = G.height - Math.min(v / G.maxMs, 1) * G.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const avg = sum / G.samples;
    ctx.fillStyle = G.text;
    ctx.font = G.font;
    ctx.fillText(`${avg.toFixed(1)} ms  ${(1000 / Math.max(avg, 0.001)).toFixed(0)} fps`, 6, 13);
  };

  return {
    push(ms) {
      samples[head] = ms;
      head = (head + 1) % G.samples;
      draw();
    },
    setVisible(v) {
      visible = v;
      canvas.style.display = v ? 'block' : 'none';
    },
    dispose() {
      canvas.remove();
    },
  };
}
