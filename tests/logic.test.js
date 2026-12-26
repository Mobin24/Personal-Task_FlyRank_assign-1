const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');
const T = '2026-12-26';
const withDays = (days, recovered = []) => ({ tasks: [], recovered, log: Object.fromEntries(days.map(d => [d, ['a']])) });

test('streak counts back from today', () => assert.equal(L.currentStreak(withDays(['2026-12-24', '2026-12-25', T]), T), 3));
test('an unfinished today does not break the streak', () => assert.equal(L.currentStreak(withDays(['2026-12-24', '2026-12-25']), T), 2));
test('a missed yesterday breaks the streak', () => assert.equal(L.currentStreak(withDays(['2026-12-24']), T), 0));
test('streaks cross month and year ends', () => assert.equal(L.currentStreak(withDays(['2026-12-31', '2027-01-01']), '2027-01-01'), 2));
test('best streak finds the longest run', () => assert.equal(L.bestStreak(withDays(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'])), 3));
test('recovery restores the streak', () => {
  const s = L.recover(withDays(['2026-12-23', '2026-12-24']), T);
  assert.equal(L.currentStreak(s, T), 3);
});
test('only one recovery in seven days', () => {
  assert.equal(L.canRecover(withDays(['2026-12-24'], ['2026-12-20']), T), false);
  assert.equal(L.canRecover(withDays(['2026-12-24'], ['2026-12-18']), T), true);
});
test('two missed days cannot be recovered', () => assert.equal(L.canRecover(withDays(['2026-12-23']), T), false));
test('titles are trimmed, and empty, long or repeated ones are refused', () => {
  const s = L.addTask(L.emptyState(), '  Read   docs ', '1');
  assert.equal(s.tasks[0].title, 'Read docs');
  assert.throws(() => L.addTask(s, '   ', '2'));
  assert.throws(() => L.addTask(s, 'x'.repeat(81), '2'));
  assert.throws(() => L.addTask(s, 'read docs', '2'));
});
test('rename keeps the id and the order', () => {
  let s = L.addTask(L.addTask(L.emptyState(), 'A', '1'), 'B', '2');
  s = L.renameTask(s, '1', 'C');
  assert.deepEqual(s.tasks, [{ id: '1', title: 'C' }, { id: '2', title: 'B' }]);
});
test('deleting a task keeps history', () => {
  let s = L.toggle(L.addTask(L.emptyState(), 'A', '1'), '1', T);
  s = L.removeTask(s, '1');
  assert.equal(L.currentStreak(s, T), 1);
});
test('broken saved data falls back to empty', () => {
  for (const bad of [null, '', '{', '[]', '{"tasks":1}']) assert.deepEqual(L.parseState(bad), L.emptyState());
});
