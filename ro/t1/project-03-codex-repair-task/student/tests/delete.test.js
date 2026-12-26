import assert from 'node:assert/strict';
import test from 'node:test';
import { useServer } from './helpers.js';

const getBaseUrl = useServer();

test('ștergerea unui indiciu întoarce 204 fără corp', async () => {
  const response = await fetch(`${getBaseUrl()}/api/clues/clue-1`, {
    method: 'DELETE',
  });

  assert.equal(response.status, 204);
  assert.equal(await response.text(), '');
});