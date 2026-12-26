// Pure task and streak rules. No DOM and no storage, so they can be tested in Node.
(function (root) {
  const DAY = 86400000;

  // Local calendar date as YYYY-MM-DD. toISOString() would give the UTC date,
  // which is still "yesterday" until 6 am in Dhaka.
  function dateKey(d = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // Day maths in UTC, so daylight-saving changes cannot skip or repeat a day.
  function addDays(key, n) {
    return new Date(Date.parse(key + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
  }

  const emptyState = () => ({ tasks: [], log: {}, recovered: [] });

  // A day is active if something was completed, or if it was recovered.
  const isActive = (state, key) =>
    (state.log[key] || []).length > 0 || state.recovered.includes(key);

  // Today only adds to the streak. An unfinished today does not break it.
  function currentStreak(state, today) {
    let day = isActive(state, today) ? today : addDays(today, -1);
    let count = 0;
    while (isActive(state, day)) { count++; day = addDays(day, -1); }
    return count;
  }

  function bestStreak(state) {
    const days = [...new Set([...Object.keys(state.log), ...state.recovered])]
      .filter(k => isActive(state, k)).sort();
    let best = 0, run = 0, prev = null;
    for (const day of days) {
      run = prev && addDays(prev, 1) === day ? run + 1 : 1;
      best = Math.max(best, run);
      prev = day;
    }
    return best;
  }

  // Yesterday can be recovered if the day before it was active
  // and no other recovery was used in the previous 7 days.
  function canRecover(state, today) {
    const missed = addDays(today, -1);
    if (isActive(state, missed) || !isActive(state, addDays(missed, -1))) return false;
    return !state.recovered.some(k => k > addDays(missed, -7));
  }

  const recover = (state, today) => canRecover(state, today)
    ? { ...state, recovered: [...state.recovered, addDays(today, -1)] } : state;

  function addTask(state, title, id) {
    const clean = title.trim().replace(/\s+/g, ' ');
    if (!clean) throw new Error('Type a task name first.');
    if (clean.length > 80) throw new Error('Keep the name to 80 characters or fewer.');
    if (state.tasks.some(t => t.title.toLowerCase() === clean.toLowerCase()))
      throw new Error('You already have a task with that name.');
    return { ...state, tasks: [...state.tasks, { id, title: clean }] };
  }

  function renameTask(state, id, title) {
    const others = { ...state, tasks: state.tasks.filter(t => t.id !== id) };
    const renamed = addTask(others, title, id).tasks.at(-1); // same checks as a new task
    return { ...state, tasks: state.tasks.map(t => (t.id === id ? renamed : t)) };
  }

  // The log is kept, so deleting a task never rewrites past days.
  const removeTask = (state, id) => ({ ...state, tasks: state.tasks.filter(t => t.id !== id) });

  function toggle(state, id, key) {
    const done = state.log[key] || [];
    const next = done.includes(id) ? done.filter(x => x !== id) : [...done, id];
    return { ...state, log: { ...state.log, [key]: next } };
  }

  // Saved data can be missing, broken or edited by hand. Fall back instead of crashing.
  function parseState(text) {
    try {
      const s = JSON.parse(text);
      if (!s || !Array.isArray(s.tasks) || !Array.isArray(s.recovered) || typeof s.log !== 'object' || !s.log)
        return emptyState();
      const log = Object.fromEntries(Object.entries(s.log).filter(([, v]) => Array.isArray(v)));
      return { tasks: s.tasks.filter(t => t && t.id && typeof t.title === 'string'), log, recovered: s.recovered };
    } catch { return emptyState(); }
  }

  const api = { dateKey, addDays, emptyState, isActive, currentStreak, bestStreak, canRecover, recover,
    addTask, renameTask, removeTask, toggle, parseState };
  root.TaskLogic = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
