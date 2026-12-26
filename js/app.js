// Connects the rules in logic.js to the page.
const L = globalThis.TaskLogic;
const KEY = 'daily-tasks-v1';
const $ = id => document.getElementById(id);

function read() { try { return L.parseState(localStorage.getItem(KEY)); } catch { return L.emptyState(); } }
let state = read();
let editing = null;

function say(text, isError = false) {
  $('message').textContent = text;
  $('message').classList.toggle('error', isError);
}

function save(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { say('This browser is blocking storage, so changes will be lost when you close the page.', true); }
  render();
}

function button(text, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'quiet'; b.textContent = text;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}

function taskRow(task, today) {
  const li = document.createElement('li');
  li.dataset.id = task.id;
  if (editing === task.id) {
    const form = document.createElement('form');
    form.className = 'edit';
    const input = Object.assign(document.createElement('input'), { value: task.title, maxLength: 80 });
    input.setAttribute('aria-label', 'New name for ' + task.title);
    const stop = () => { editing = null; render(); focusTask(task.id); };
    const ok = Object.assign(document.createElement('button'), { textContent: 'Save' });
    form.append(input, ok, button('Cancel', 'Cancel editing', stop));
    form.addEventListener('submit', e => {
      e.preventDefault();
      try { const next = L.renameTask(state, task.id, input.value); editing = null; save(next); say('Renamed.'); focusTask(task.id); }
      catch (err) { say(err.message, true); input.focus(); }
    });
    form.addEventListener('keydown', e => { if (e.key === 'Escape') stop(); });
    li.append(form);
    return li;
  }
  const done = (state.log[today] || []).includes(task.id);
  const label = document.createElement('label');
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: done });
  box.addEventListener('change', () => { save(L.toggle(state, task.id, L.dateKey())); focusTask(task.id); });
  const text = document.createElement('span');
  text.textContent = task.title; // textContent, so a task name can never run as HTML
  label.append(box, text);
  li.classList.toggle('done', done);
  li.append(label,
    button('Edit', 'Edit ' + task.title, () => { editing = task.id; render(); $('tasks').querySelector('.edit input').select(); }),
    button('Delete', 'Delete ' + task.title, () => {
      const before = state;
      save(L.removeTask(state, task.id));
      say(`Deleted "${task.title}". `);
      $('message').append(button('Undo', 'Undo delete', () => { save(before); say('Restored.'); focusTask(task.id); }));
      $('message').querySelector('button').focus();
    }));
  return li;
}

const focusTask = id => $('tasks').querySelector(`[data-id="${id}"] input`)?.focus();

function render() {
  const today = L.dateKey();
  const doneToday = state.tasks.filter(t => (state.log[today] || []).includes(t.id)).length;
  $('today').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  $('tasks').replaceChildren(...state.tasks.map(t => taskRow(t, today)));
  $('empty').hidden = state.tasks.length > 0;

  const streak = L.currentStreak(state, today);
  $('streak').textContent = streak;
  $('streak-unit').textContent = streak === 1 ? 'day in a row' : 'days in a row';
  $('best').textContent = L.bestStreak(state);
  $('count').textContent = `${doneToday} of ${state.tasks.length}`;
  $('progress').max = state.tasks.length || 1;
  $('progress').value = doneToday;
  $('recover-box').hidden = !L.canRecover(state, today);

  $('history').replaceChildren(...Array.from({ length: 28 }, (_, i) => {
    const key = L.addDays(today, i - 27);
    const n = (state.log[key] || []).length;
    const rescued = !n && state.recovered.includes(key);
    const li = document.createElement('li');
    li.className = rescued ? 'rescued' : n ? 'active' : '';
    const text = `${key}: ${rescued ? 'recovered' : n + ' done'}`;
    li.title = text;
    const hidden = Object.assign(document.createElement('span'), { className: 'sr', textContent: text });
    const num = Object.assign(document.createElement('span'), { textContent: Number(key.slice(8)) });
    num.setAttribute('aria-hidden', 'true');
    li.append(num, hidden);
    return li;
  }));
}

$('add').addEventListener('submit', e => {
  e.preventDefault();
  try {
    save(L.addTask(state, $('title').value, Date.now().toString(36) + Math.random().toString(36).slice(2, 6)));
    $('title').value = '';
    say('Added.');
  } catch (err) { say(err.message, true); }
  $('title').focus();
});
$('recover').addEventListener('click', () => { save(L.recover(state, L.dateKey())); say('Yesterday recovered. Your streak continues.'); $('title').focus(); });

const dark = () => document.documentElement.dataset.theme === 'dark';
function setTheme(theme) { document.documentElement.dataset.theme = theme; $('theme').textContent = dark() ? 'Light mode' : 'Dark mode'; }
let savedTheme; try { savedTheme = localStorage.getItem('theme'); } catch {}
setTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('theme').addEventListener('click', () => { setTheme(dark() ? 'light' : 'dark'); try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {} });

// Another tab changed the data, or the page was left open past midnight.
addEventListener('storage', e => { if (e.key === KEY) { state = read(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !editing) render(); });
render();
