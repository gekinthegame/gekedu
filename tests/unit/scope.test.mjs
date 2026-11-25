// The doorway to family-owned data (api/src/scope.js) and the script that guards it
// (docs/FAMILY_TRACK.md, "Ownership"; part of check X11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { checkScope } from '../../tools/check-scope.mjs';
import { scoped, shared, crossFamily, FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';
import { memoryDatabase } from '../helpers/direct.mjs';

test('a statement on a family-owned table is refused unless it names its family', () => {
  const db = memoryDatabase();
  try {
    const family = scoped(db, { familyId: 'fam-1' });
    for (const table of FAMILY_TABLES) {
      assert.throws(() => family.stmt(`SELECT * FROM ${table}`), /does not name its family/, table);
      assert.throws(() => shared(db).stmt(`SELECT * FROM ${table}`), /must go through scoped/, table);
    }
    for (const table of LEARNING_TABLES) {
      assert.throws(() => family.stmt(`SELECT * FROM ${table}`), /does not name its family/, table);
      assert.throws(() => shared(db).stmt(`SELECT * FROM ${table}`), /must go through scoped/, table);
      // With a child, naming the family alone is not enough for a learning table.
      assert.throws(() => family.withChild('kid-1').stmt(`SELECT * FROM ${table} WHERE family_id = @family`), /does not name its child/, table);
      assert.ok(family.withChild('kid-1').stmt(`SELECT * FROM ${table} WHERE child_id = @child`));
      assert.ok(family.stmt(`SELECT * FROM ${table} WHERE family_id = @family`), 'a parent reads across their own children by family');
    }
    // Sub-queries and joins are covered too: the table is found wherever it appears.
    assert.throws(() => family.stmt('SELECT 1 WHERE EXISTS (SELECT 1 FROM attempt a WHERE a.id = ?)', 'x'), /does not name its family/);
    assert.throws(() => shared(db).stmt("DELETE FROM throttle WHERE key IN (SELECT id FROM child)"), /must go through scoped/);
    // Words that merely contain a table name, or appear as text, are not tables.
    assert.ok(shared(db).stmt("SELECT value FROM setting WHERE key = 'home_family'"));
    assert.ok(shared(db).stmt("SELECT family_id, child_id, 'parent' AS role FROM challenge WHERE purpose = 'operator-setup'"));
  } finally { db.close(); }
});

test('the owner comes from the scope, never from the arguments, and lands in the right places', async () => {
  const db = memoryDatabase();
  try {
    db.sqlite.prepare("INSERT INTO family (id, created_at, origin) VALUES ('fam-1', 1, 'signup'), ('fam-2', 1, 'signup')").run();
    db.sqlite.prepare("INSERT INTO child (id, family_id, display_name, created_at) VALUES ('kid-1', 'fam-1', 'One', 1), ('kid-2', 'fam-2', 'Two', 1)").run();
    const one = scoped(db, { familyId: 'fam-1' });
    assert.deepEqual((await one.all('SELECT id FROM child WHERE family_id = @family AND display_name <> ? ORDER BY id', 'nobody')).map((r) => r.id), ['kid-1']);
    assert.equal(await one.first('SELECT id FROM child WHERE id = ? AND family_id = @family', 'kid-2'), null, "another family's child is simply not there");
    assert.equal((await one.first('SELECT ? AS a, @family AS f, ? AS b', 'x', 'y')).f, 'fam-1');
    assert.deepEqual({ ...(await one.withChild('kid-1').first('SELECT @child AS c, ? AS a, @family AS f', 'x')) }, { c: 'kid-1', a: 'x', f: 'fam-1' });
    assert.throws(() => one.stmt('SELECT id FROM child WHERE family_id = @family AND id = ?'), /too few values/);
    assert.throws(() => one.stmt('SELECT id FROM child WHERE family_id = @family', 'extra'), /too many values/);
    assert.throws(() => one.stmt('SELECT @child'), /without a child/);
    assert.throws(() => scoped(db, { familyId: '' }), /needs a family/);
    assert.throws(() => scoped(db, {}), /needs a family/);
    assert.throws(() => crossFamily(db, 'because-i-want-to'), /not a permitted reason/);
  } finally { db.close(); }
});

test('the ownership check passes on the project, and fails when a file goes around the doorway', () => {
  assert.deepEqual(checkScope(ROOT).problems, []);
  const copy = mkdtempSync(path.join(tmpdir(), 'gek-scope-'));
  try {
    cpSync(path.join(ROOT, 'api', 'src'), path.join(copy, 'api', 'src'), { recursive: true });
    const file = path.join(copy, 'api', 'src', 'learning.js');
    const original = readFileSync(file, 'utf8');
    writeFileSync(file, `${original}\nexport const peek = (db) => db.prepare('SELECT * FROM attempt').all();\n`);
    assert.match(checkScope(copy).problems.join('\n'), /learning\.js:\d+: prepares a statement directly/);
    writeFileSync(file, `${original}\nexport const peek = (db) => crossFamily(db, 'curiosity').all('SELECT * FROM attempt');\n`);
    assert.match(checkScope(copy).problems.join('\n'), /"curiosity" is not a permitted reason/);
    writeFileSync(file, `${original}\nconst why = 'operator';\nexport const peek = (db) => crossFamily(db, why).all('SELECT * FROM attempt');\n`);
    assert.match(checkScope(copy).problems.join('\n'), /must name its reason as a plain string/);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});
