import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeEvents } from '../src/safe-normalizer.js';

// Contract: datele calendaristice inexistente trebuie respinse,
// chiar dacă Date.parse le normalizează automat.

test('respinge data calendaristică invalidă 30 februarie', () => {
  const events = [
    {
      id: 'X',
      occurredAt: '2026-02-30T00:00:00Z',
      active: true,
      durationMs: 10,
    },
  ];

  assert.throws(
    () => normalizeEvents(events),
    {
      name: 'TypeError',
      message: 'eveniment invalid la indexul 0',
    }
  );
});

test('acceptă 29 februarie într-un an bisect', () => {
  const events = [
    {
      id: 'Y',
      occurredAt: '2024-02-29T00:00:00Z',
      active: true,
      durationMs: 10,
    },
  ];

  assert.deepEqual(normalizeEvents(events), events);
});