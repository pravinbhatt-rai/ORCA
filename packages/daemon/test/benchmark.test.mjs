import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmarkDataset, evaluateRouting } from '../../../scripts/evaluate-routing.mjs';

test('routing dataset is deterministic and explicit that it does not execute a model', () => {
  assert.equal(benchmarkDataset.tasks.length, 10);
  assert.deepEqual(benchmarkDataset.tasks.map((task) => task.id), [
    'simple-local', 'research', 'coding', 'data-analysis', 'document-processing',
    'delegation', 'parallel', 'permission-sensitive', 'missing-capability', 'recovery',
  ]);
  const first = evaluateRouting();
  const second = evaluateRouting();
  assert.deepEqual(first, second);
  assert.equal(first.real_model_execution, false);
  assert.equal(first.provider_calls, 0);
  assert.equal(first.metrics.completion_rate, null);
  assert.equal(first.metrics.correctness, null);
  assert.equal(first.tasks.find((row) => row.id === 'permission-sensitive').policy_decision, 'ask');
});
