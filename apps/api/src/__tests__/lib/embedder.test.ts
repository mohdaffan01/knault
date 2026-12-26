import { describe, expect, it } from 'vitest';
import { LocalHashEmbedder } from '../../rag/embedder.js';

function dot(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

describe('LocalHashEmbedder', () => {
  it('returns deterministic L2-normalized vectors of fixed dimension', async () => {
    const embedder = new LocalHashEmbedder(128);
    const v1 = await embedder.embedText('Normalization reduces data redundancy');
    const v2 = await embedder.embedText('Normalization reduces data redundancy');

    expect(v1).toHaveLength(128);
    expect(v1).toEqual(v2);

    const norm = Math.sqrt(dot(v1, v1));
    expect(Math.abs(norm - 1)).toBeLessThan(0.001);
  });

  it('scores related text closer than unrelated text', async () => {
    const embedder = new LocalHashEmbedder(384);
    const query = await embedder.embedText('SQL inner join tables');
    const related = await embedder.embedText('SQL join combines rows from two tables');
    const unrelated = await embedder.embedText('Photosynthesis converts sunlight into glucose');

    expect(dot(query, related)).toBeGreaterThan(dot(query, unrelated));
  });
});
