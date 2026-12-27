const byId = id => document.getElementById(id);

// The page edges follow the same two curves from the spine.
for (let i = 0; i < 22; i++) {
  const t = i / 21;
  const edge = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  edge.setAttribute('d', `M${13 + 39*t} ${96 - 58*t}
    C${72 - 4*t} ${94 - 51*t} ${97 + 19*t} ${64 - 63*t} 152 ${116 - 20*t}
    C${195 - 11*t} ${88 - 5*t} ${216 + 14*t} ${104 - 74*t} ${291 - 44*t} ${96 - 64*t}`);
  edge.setAttribute('stroke-width', i % 7 === 0 ? 1.25 : .87);
  edge.setAttribute('stroke-opacity', .7 + .27*t);
  byId('pages').append(edge);
}

const minutes = [115, 145, 95, 175, 140, 110, 80];
const days = '一二三四五六日';
const day = byId('day');
const columns = minutes.map((duration, index) => {
  const el = document.createElement('span');
  el.className = 'column';
  el.style.setProperty('--height', `${duration / Math.max(...minutes) * 68}px`);
  el.textContent = days[index];
  byId('bars').append(el);
  return el;
});
function selectDay() {
  const index = day.valueAsNumber;
  columns.forEach((column, i) => column.classList.toggle('selected', i === index));
  const date = `5 月 ${11 + index} 日 · 周${days[index]}`;
  const duration = `${Math.floor(minutes[index] / 60)} 小时 ${minutes[index] % 60} 分钟`;
  byId('date').textContent = date;
  byId('daily-time').textContent = duration;
  day.setAttribute('aria-valuetext', date + '，' + duration);
}
day.addEventListener('input', selectDay);
selectDay();

const tasks = [...document.querySelectorAll('.weekly .kai-checkbox input')];
function countDone() {
  byId('done').textContent = `${tasks.filter(task => task.checked).length} / ${tasks.length} 已完成`;
}
tasks.forEach(task => task.addEventListener('change', countDone));
countDone();

const bookmark = byId('bookmark');
bookmark.onclick = () => bookmark.setAttribute('aria-pressed', String(bookmark.getAttribute('aria-pressed') !== 'true'));

const note = byId('note'), draft = byId('draft');
function editNote(editing) {
  note.hidden = byId('read-actions').hidden = editing;
  byId('editor').hidden = !editing;
  (editing ? draft : byId('edit')).focus();
}
byId('edit').onclick = () => {
  draft.setCustomValidity('');
  draft.value = [...note.children].map(p => p.textContent).join('\n\n');
  editNote(true);
};
byId('cancel').onclick = () => editNote(false);
draft.oninput = () => draft.setCustomValidity(draft.value.trim() ? '' : '请先写下一段文字。');
byId('editor').onsubmit = event => {
  event.preventDefault();
  note.replaceChildren(...draft.value.trim().split(/\n\s*\n+/).map(text => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  }));
  editNote(false);
};
