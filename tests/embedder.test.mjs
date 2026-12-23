import assert from 'node:assert/strict';
import test from 'node:test';
import { LocalHashEmbedder } from '../apps/api/dist/rag/embedder.js';

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

test('LocalHashEmbedder returns deterministic L2-normalized vectors of fixed dimension', async () => {
  const embedder = new LocalHashEmbedder(128);
  const v1 = await embedder.embedText('Normalization reduces data redundancy');
  const v2 = await embedder.embedText('Normalization reduces data redundancy');

  assert.equal(v1.length, 128);
  assert.deepEqual(v1, v2);

  const norm = Math.sqrt(dot(v1, v1));
  assert.ok(Math.abs(norm - 1) < 0.001, `Expected unit norm, got ${norm}`);
});

test('LocalHashEmbedder scores related text closer than unrelated text', async () => {
  const embedder = new LocalHashEmbedder(384);
  const query = await embedder.embedText('SQL inner join tables');
  const related = await embedder.embedText('SQL join combines rows from two tables');
  const unrelated = await embedder.embedText('Photosynthesis converts sunlight into glucose');

  assert.ok(
    dot(query, related) > dot(query, unrelated),
    'Expected related chunk similarity to exceed unrelated chunk similarity',
  );
});
