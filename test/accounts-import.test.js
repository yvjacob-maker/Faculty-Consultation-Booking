const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

const databasePath = require.resolve('../src/database');
const databaseModule = new Module(databasePath);
databaseModule.loaded = true;
databaseModule.exports = {
  runAsync: async () => ({}),
  getAsync: async () => undefined,
  allAsync: async () => [
    { username: `${new Date().getFullYear()}-0001`, email: '' }
  ],
  withTransaction: async (work) => work()
};
require.cache[databasePath] = databaseModule;

const { previewImport } = require('../src/accounts');

test('bulk import previews generated student IDs without an ID column', async () => {
  const preview = await previewImport({
    role: 'student',
    table: [
      ['name', 'email', 'program'],
      ['Ana Reyes', 'ana.reyes@ccsched.site', 'BSIT']
    ]
  });

  assert.equal(preview.valid, 1);
  assert.equal(preview.rows[0].id, `${new Date().getFullYear()}-0002`);
});

test('bulk import ignores an optional supplied ID and generates a new one', async () => {
  const preview = await previewImport({
    role: 'student',
    table: [
      ['id', 'name', 'email', 'program'],
      ['provided-123', 'Mark Dela Cruz', 'mark.delacruz@ccsched.site', 'BSCS']
    ]
  });

  assert.equal(preview.valid, 1);
  assert.notEqual(preview.rows[0].id, 'provided-123');
  assert.equal(preview.rows[0].id, `${new Date().getFullYear()}-0002`);
});

test('bulk import generates an administrator ID', async () => {
  const preview = await previewImport({
    role: 'administrator',
    table: [
      ['name', 'email', 'program'],
      ['CCS Admin Office', 'cc.admin@ccsched.site', 'CCS Admin Office']
    ]
  });

  assert.equal(preview.valid, 1);
  assert.equal(preview.rows[0].id, 'A-0001');
});
