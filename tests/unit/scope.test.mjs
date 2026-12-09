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

test('L12: only the operator\'s library code may write the library; the ownership check fails when a parent or student route does', () => {
  const copy = mkdtempSync(path.join(tmpdir(), 'gek-scope-library-'));
  const src = path.join(copy, 'api', 'src');
  const edit = (name, change) => { const file = path.join(src, name); writeFileSync(file, change(readFileSync(file, 'utf8'))); };
  const fresh = () => { rmSync(copy, { recursive: true, force: true }); cpSync(path.join(ROOT, 'api', 'src'), src, { recursive: true }); };
  try {
    fresh();
    assert.deepEqual(checkScope(copy).problems, []);
    // A parent route that releases a draft, written across two lines as a real statement might be.
    edit('learning.js', (text) => `${text}\nexport const sneaky = (q) => q.run(\`UPDATE\n   library_pack SET state = 'released' WHERE pack_id = ?\`, 'x');\n`);
    assert.match(checkScope(copy).problems.join('\n'), /learning\.js:\d+: writes library_pack; only library\.js/);
    fresh();
    edit('app.js', (text) => `${text}\nconst forged = "INSERT OR REPLACE INTO library_event (at, event, pack_id, version) VALUES (1, 'released', 'x', 1)";\n`);
    assert.match(checkScope(copy).problems.join('\n'), /app\.js:\d+: writes library_event/);
    fresh();
    edit('learning.js', (text) => `${text}\nconst gone = 'DELETE FROM library_pack';\n`);
    assert.match(checkScope(copy).problems.join('\n'), /learning\.js:\d+: writes library_pack/);
    // The library file itself may not grow a route for a parent or a child.
    fresh();
    edit('library.js', (text) => text.replace("route('GET', '/api/operator/library', OPERATOR,", "route('GET', '/api/parent/library-all', PARENT,"));
    const problems = checkScope(copy).problems.join('\n');
    assert.match(problems, /library\.js:\d+: library\.js may register operator routes only, and names PARENT/);
    assert.match(problems, /library\.js:\d+: route \/api\/parent\/library-all is not an operator route/);
    // Reading the library from a family's statement is allowed (a join, to find a withdrawal).
    fresh();
    edit('learning.js', (text) => `${text}\nconst reading = 'SELECT state FROM library_pack WHERE pack_id = ?';\n`);
    assert.deepEqual(checkScope(copy).problems, []);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});

test('K11: only lessons.js may write the new lessons; the ownership check fails when another file or a parent route does', () => {
  const copy = mkdtempSync(path.join(tmpdir(), 'gek-scope-lessons-'));
  const src = path.join(copy, 'api', 'src');
  const edit = (name, change) => { const file = path.join(src, name); writeFileSync(file, change(readFileSync(file, 'utf8'))); };
  const fresh = () => { rmSync(copy, { recursive: true, force: true }); cpSync(path.join(ROOT, 'api', 'src'), src, { recursive: true }); };
  try {
    fresh();
    assert.deepEqual(checkScope(copy).problems, []);
    edit('lesson-library.js', (text) => `${text}\nexport const sneaky = (q) => q.run(\`UPDATE\n   library_lesson SET state = 'released' WHERE lesson_id = ?\`, 'x');\n`);
    assert.match(checkScope(copy).problems.join('\n'), /lesson-library\.js:\d+: writes library_lesson; only lessons\.js/);
    fresh();
    edit('library.js', (text) => `${text}\nconst swapped = "INSERT OR REPLACE INTO library_lesson_file (lesson_id, version, path, bytes, content) VALUES ('x', 1, 'key.json', 1, 'eA==')";\n`);
    assert.match(checkScope(copy).problems.join('\n'), /library\.js:\d+: writes library_lesson_file; only lessons\.js/);
    fresh();
    edit('app.js', (text) => `${text}\nconst forged = 'DELETE FROM library_lesson_event';\n`);
    assert.match(checkScope(copy).problems.join('\n'), /app\.js:\d+: writes library_lesson_event/);
    fresh();
    edit('lessons.js', (text) => text.replace("route('GET', '/api/operator/lessons', OPERATOR,", "route('GET', '/api/parent/lessons-all', PARENT,"));
    const problems = checkScope(copy).problems.join('\n');
    assert.match(problems, /lessons\.js:\d+: lessons\.js may register operator routes only, and names PARENT/);
    assert.match(problems, /lessons\.js:\d+: route \/api\/parent\/lessons-all is not an operator route/);
    // Reading released lessons from a parent's route is allowed.
    fresh();
    edit('lesson-library.js', (text) => `${text}\nconst reading = 'SELECT state FROM library_lesson WHERE lesson_id = ?';\n`);
    assert.deepEqual(checkScope(copy).problems, []);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});
