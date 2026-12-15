import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultSettings } from '../../../src/lib/contracts';

describe('audio module in Node', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates no AudioContext on import or construction', async () => {
    let created = 0;
    class CountingAudioContext {
      constructor() {
        created += 1;
      }
      resume(): Promise<void> {
        return Promise.resolve();
      }
    }
    vi.stubGlobal('AudioContext', CountingAudioContext);
    vi.stubGlobal('OfflineAudioContext', CountingAudioContext);
    vi.resetModules();
    const audio = await import('../../../src/lib/audio');
    const system = audio.createAudioSystem(createDefaultSettings().audio);
    system.setArea('the-cloud');
    system.setFlatness(0.5);
    system.setMix(500, 0.5);
    system.playUi('click');
    system.playChime();
    system.blip('pip', 'Hello!');
    system.handleEvent({ type: 'checkpoint/reached', checkpointId: 'a' });
    system.dispose();
    expect(created).toBe(0);
    expect(system.unlocked).toBe(false);
  });

  it('unlock rejects cleanly without Web Audio', async () => {
    vi.resetModules();
    const audio = await import('../../../src/lib/audio');
    const system = audio.createAudioSystem(createDefaultSettings().audio);
    await expect(system.unlock()).rejects.toThrow(/Web Audio/);
  });
});
