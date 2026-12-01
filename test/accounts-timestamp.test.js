const assert = require('node:assert/strict');
const test = require('node:test');
const { dbTimestamp } = require('../src/accounts');

test('database timestamps returned as Date objects serialize as valid UTC timestamps', () => {
  const timestamp = new Date('2026-12-01T04:05:06.000Z');

  assert.equal(dbTimestamp(timestamp), '2026-12-01T04:05:06.000Z');
});

test('database timestamps returned as JavaScript date strings preserve their offset', () => {
  assert.equal(
    dbTimestamp('Wed Dec 02 2026 14:15:59 GMT+0800 (Philippine Standard Time)'),
    '2026-12-02T06:15:59.000Z'
  );
});

test('invalid Date timestamps return null', () => {
  assert.equal(dbTimestamp(new Date('invalid')), null);
});
