import { describe, expect, it } from 'vitest';
import { CREATURES } from '../data/creatures';
import { scoreAnswer } from './scoring';

// Question q1 (canonical "Cork"; anchors: ireland, irish, cork, munster, douglas).

describe('scoreAnswer', () => {
  it('awards full depth for the canonical answer', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'Cork', []);
    expect(result.depthGainedM).toBe(2000);
    expect(result.insightTier).toBe('awakened_memory');
    expect(result.flavorText).toBe(CREATURES.surface.reactions.awakened_memory);
  });

  it('accepts aliases regardless of case and punctuation', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'County Cork!', []);
    expect(result.depthGainedM).toBe(2000);
  });

  it('gives partial depth per anchor phrase found', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'Ireland, Cork', []);
    expect(result.depthGainedM).toBe(1200);
    expect(result.insightTier).toBe('past_life_echo');
  });

  it('caps partial answers below a full descent', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'ireland irish cork munster douglas', []);
    expect(result.depthGainedM).toBe(1800);
    expect(result.insightTier).toBe('past_life_echo');
  });

  it('scores a miss as still water', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'Paris', []);
    expect(result.depthGainedM).toBe(0);
    expect(result.insightTier).toBe('still_water');
  });

  it('uses the timeout reaction for an empty timed-out answer', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', '', [], true);
    expect(result.timedOut).toBe(true);
    expect(result.depthGainedM).toBe(0);
    expect(result.flavorText).toBe(CREATURES.surface.timeoutReaction);
  });

  it('flags answers repeated from a prior life', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', 'Ireland', ['ireland']);
    expect(result.repeatedPastLifeAnswer).toBe(true);
  });

  it('does not flag an empty answer as an echo', async () => {
    const result = await scoreAnswer('krillion-murphy', 'q1', '   ', ['']);
    expect(result.repeatedPastLifeAnswer).toBe(false);
  });
});
