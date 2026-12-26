/* Run with: node test.js */
const assert = require('assert');
const B = require('./core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (err) { console.error('FAIL ' + name); console.error('     ' + err.message); process.exitCode = 1; }
}

test('yes is a yes', () => {
  assert.strictEqual(B.readBoolean('yes'), 'yes');
});

test('a capital Y is a yes', () => {
  assert.strictEqual(B.readBoolean('Y'), 'yes');
});

test('TRUE is a yes', () => {
  assert.strictEqual(B.readBoolean('TRUE'), 'yes');
});

test('a single t is a yes', () => {
  assert.strictEqual(B.readBoolean('t'), 'yes');
});

test('1 is a yes', () => {
  assert.strictEqual(B.readBoolean('1'), 'yes');
});

test('on is a yes', () => {
  assert.strictEqual(B.readBoolean('on'), 'yes');
});

test('no is a no', () => {
  assert.strictEqual(B.readBoolean('no'), 'no');
});

test('FALSE is a no', () => {
  assert.strictEqual(B.readBoolean('FALSE'), 'no');
});

test('0 is a no', () => {
  assert.strictEqual(B.readBoolean('0'), 'no');
});

test('Arabic yes and no are read', () => {
  assert.strictEqual(B.readBoolean('نعم'), 'yes');
  assert.strictEqual(B.readBoolean('لا'), 'no');
});

test('a trailing full stop is ignored', () => {
  assert.strictEqual(B.readBoolean('Yes.'), 'yes');
});

test('spaces around the value are ignored', () => {
  assert.strictEqual(B.readBoolean('  no  '), 'no');
});

test('an empty cell is not a value', () => {
  assert.strictEqual(B.readBoolean(''), '');
});

test('maybe is not a yes or a no', () => {
  assert.strictEqual(B.readBoolean('maybe'), '');
});

test('2 is not a yes', () => {
  assert.strictEqual(B.readBoolean('2'), '');
});

const ROWS = [
  ['id', 'subscribed', 'city'],
  ['1', 'Yes', 'Lisbon'],
  ['2', 'TRUE', 'Berlin'],
  ['3', '1', 'Milan'],
  ['4', 'no', 'Rome'],
  ['5', '0', 'Oslo'],
  ['6', '', 'Zarqa'],
  ['7', 'maybe', 'Aqaba']
];

test('every form ends up as the target value', () => {
  const out = B.fixColumn(ROWS, { column: 1, target: 'true-false' });
  assert.strictEqual(out.rows[1][1], 'true');
  assert.strictEqual(out.rows[2][1], 'true');
  assert.strictEqual(out.rows[3][1], 'true');
  assert.strictEqual(out.rows[4][1], 'false');
  assert.strictEqual(out.rows[5][1], 'false');
});

test('the target can be yes and no', () => {
  const out = B.fixColumn(ROWS, { column: 1, target: 'yes-no' });
  assert.strictEqual(out.rows[1][1], 'yes');
  assert.strictEqual(out.rows[4][1], 'no');
});

test('the target can be one and zero', () => {
  const out = B.fixColumn(ROWS, { column: 1, target: 'one-zero' });
  assert.strictEqual(out.rows[1][1], '1');
  assert.strictEqual(out.rows[4][1], '0');
});

test('the target can be Y and N', () => {
  const out = B.fixColumn(ROWS, { column: 1, target: 'y-n' });
  assert.strictEqual(out.rows[1][1], 'Y');
  assert.strictEqual(out.rows[4][1], 'N');
});

test('a value it cannot read keeps its text and is reported', () => {
  const out = B.fixColumn(ROWS, { column: 1 });
  assert.strictEqual(out.rows[7][1], 'maybe');
  assert.strictEqual(out.unknown.length, 1);
  assert.strictEqual(out.unknown[0].row, 8);
});

test('empty cells are counted apart', () => {
  assert.strictEqual(B.fixColumn(ROWS, { column: 1 }).empty, 1);
});

test('the yes and no totals are counted', () => {
  const out = B.fixColumn(ROWS, { column: 1 });
  assert.strictEqual(out.yes, 3);
  assert.strictEqual(out.no, 2);
});

test('every form that was found is counted', () => {
  const out = B.fixColumn(ROWS, { column: 1 });
  assert.strictEqual(out.forms.Yes, 1);
  assert.strictEqual(out.forms.TRUE, 1);
  assert.strictEqual(out.forms['1'], 1);
});

test('a value already in the target form counts as unchanged', () => {
  const rows = [['flag'], ['true'], ['yes']];
  const out = B.fixColumn(rows, { column: 0, target: 'true-false' });
  assert.strictEqual(out.already, 1);
  assert.strictEqual(out.changed, 1);
});

test('the other columns are left alone', () => {
  const out = B.fixColumn(ROWS, { column: 1 });
  assert.deepStrictEqual(out.rows[1], ['1', 'true', 'Lisbon']);
});

test('every row is counted', () => {
  assert.strictEqual(B.fixColumn(ROWS, { column: 1 }).total, 7);
});

test('a column that is not there is refused with a reason', () => {
  assert.match(B.fixColumn(ROWS, { column: 9 }).reason, /not in the file/);
});

test('the file that was loaded is not modified', () => {
  B.fixColumn(ROWS, { column: 1 });
  assert.strictEqual(ROWS[1][1], 'Yes');
});

test('a semicolon file is read as columns', () => {
  assert.deepStrictEqual(B.parseCsv('a;b\n1;2')[1], ['1', '2']);
});

test('a quoted comma survives a round trip', () => {
  assert.strictEqual(B.parseCsv(B.toCsv([['a, b']]))[0][0], 'a, b');
});

test('an unknown target name falls back to true and false', () => {
  assert.deepStrictEqual(B.targetFor('nonsense'), { yes: 'true', no: 'false' });
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = B.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = B.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
if (passed !== 33) { console.error('expected 33 checks, ran ' + passed); process.exitCode = 1; }
