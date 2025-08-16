/* ===== Blue-Tile Table Calendar (equal-height cells + auto-fit) ===== */

/* DOM */
const monthLabel = document.getElementById('monthLabel');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

/* Start at August 2025 */
let viewYear = 2025;
let viewMonth = 7; // 0-indexed (7 = August)

/* ----- Events ----- */
// Generic Friday Movie Night is skipped on a day that has a special 🎬 single event.
const baseEvents = [
  // Singles
  { type: 'single', date: '2025-08-15', title: '🧽 Clean Fridge Day', location: 'Kitchen', time: '12:00 PM' },
  { type: 'single', date: '2025-08-22', title: '🎬 Movie Night — “The Life Aquatic”', location: 'Lounge', time: '4:00 PM' },
  { type: 'single', date: '2025-08-29', title: '🍔 Cook Out', location: 'Patio', time: '4:00 PM' },

  // Recurring
  { type: 'weekly', weekday: 3, title: '🏓 Ping Pong Wednesday', location: 'Break Room', time: 'All day' }, // Wed
  { type: 'weekly', weekday: 5, title: '🎬 Movie Night', location: 'Lounge', time: '4:00 PM' },              // Fri
];

/* ----- Helpers ----- */
function ymd(date){
  const y = date.getFullYear();
  const m = String(date.getMonth()+1).padStart(2,'0');
  const d = String(date.getDate()).padStart(2,'0');
  return `${y}-${m}-${d}`;
}
function daysInMonth(year, month){ return new Date(year, month+1, 0).getDate(); }
function startOfCalendar(year, month){
  const first = new Date(year, month, 1);
  const day = first.getDay(); // 0=Sun..6=Sat
  return new Date(year, month, 1 - day); // Sunday on/before the 1st
}
function weekdayName(i){ return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]; }
function monthName(i){
  return ['January','February','March','April','May','June','July','August','September','October','November','December'][i];
}

/* Expand weeklies for visible month; skip generic movie if a special 🎬 exists same day */
function expandEvents(year, month){
  const dim = daysInMonth(year, month);
  const first = new Date(year, month, 1);
  const last  = new Date(year, month, dim);

  const singles = [];
  for (const ev of baseEvents){
    if (ev.type !== 'single') continue;
    const d = new Date(ev.date);
    if (d.getFullYear()===year && d.getMonth()===month){
      singles.push({ date: ev.date, title: ev.title, location: ev.location, time: ev.time });
    }
  }
  const hasSpecialMovie = new Set(
    singles.filter(e => e.title.includes('🎬')).map(e => e.date)
  );

  const result = [...singles];

  for (const ev of baseEvents){
    if (ev.type !== 'weekly') continue;
    let cursor = new Date(first);
    while (cursor.getDay() !== ev.weekday) cursor.setDate(cursor.getDate()+1);
    while (cursor <= last){
      const dateStr = ymd(cursor);
      const isMovie = ev.title.includes('🎬');
      if (isMovie && hasSpecialMovie.has(dateStr)){
        cursor.setDate(cursor.getDate()+7);
        continue;
      }
      result.push({ date: dateStr, title: ev.title, location: ev.location, time: ev.time });
      cursor.setDate(cursor.getDate()+7);
    }
  }

  result.sort((a,b)=> a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title));
  return result;
}

/* ----- Render (TABLE) ----- */
function renderCalendar(year, month){
  monthLabel.textContent = `${monthName(month)} ${year}`;

  const events = expandEvents(year, month);
  const eventsByDate = events.reduce((acc, ev) => {
    (acc[ev.date] ||= []).push(ev);
    return acc;
  }, {});

  const tbody = document.getElementById('calendarBody');
  tbody.innerHTML = '';

  const start = startOfCalendar(year, month);
  let cursor = new Date(start);

  for (let w = 0; w < 6; w++){
    const tr = document.createElement('tr');

    for (let d = 0; d < 7; d++){
      const td = document.createElement('td');
      if (cursor.getMonth() !== month) td.classList.add('muted');

      // inner wrapper for scaling (so cells stay same height)
      const inner = document.createElement('div');
      inner.className = 'cell-inner';

      // Head (date + short dow)
      const head = document.createElement('div');
      head.className = 'cell-head';

      const dateEl = document.createElement('span');
      dateEl.className = 'cell-date';
      dateEl.textContent = cursor.getDate();

      const dowEl = document.createElement('span');
      dowEl.className = 'cell-dow';
      dowEl.textContent = weekdayName(cursor.getDay());

      head.append(dateEl, dowEl);
      inner.appendChild(head);

      // Events list
      const list = document.createElement('div');
      list.className = 'cell-events';
      const key = ymd(cursor);
      if (eventsByDate[key]){
        for (const ev of eventsByDate[key]){
          const wrap = document.createElement('div');
          wrap.className = 'event';
          wrap.innerHTML = `
            <div class="title">${ev.title}</div>
            <div class="meta">${ev.location}</div>
            <div class="meta">${ev.time}</div>
          `;
          list.appendChild(wrap);
        }
      }
      inner.appendChild(list);

      td.appendChild(inner);
      tr.appendChild(td);
      cursor.setDate(cursor.getDate()+1);
    }

    tbody.appendChild(tr);
  }

  // After DOM created, fit content
  fitCells();
}

/* ----- Auto-fit content to fixed-height cells ----- */
function fitCells(){
  document.querySelectorAll('.calendar-table td').forEach(td => {
    const inner = td.querySelector('.cell-inner');
    if (!inner) return;

    // Reset scale to measure correctly
    inner.style.transform = 'scale(1)';

    const available = td.clientHeight - 8; // small buffer
    const needed = inner.scrollHeight;

    let scale = available / needed;
    if (scale > 1) scale = 1;     // never upscale
    if (scale < 0.7) scale = 0.7; // readability floor (tweak if desired)

    inner.style.transform = `scale(${scale})`;
  });
}

/* Re-fit on resize (debounced) */
let _resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(fitCells, 150);
});

/* ----- Navigation ----- */
prevBtn.addEventListener('click', () => {
  viewMonth--;
  if (viewMonth < 0){ viewMonth = 11; viewYear--; }
  renderCalendar(viewYear, viewMonth);
});
nextBtn.addEventListener('click', () => {
  viewMonth++;
  if (viewMonth > 11){ viewMonth = 0; viewYear++; }
  renderCalendar(viewYear, viewMonth);
});

/* ----- Init ----- */
document.addEventListener('DOMContentLoaded', () => {
  renderCalendar(viewYear, viewMonth);
});
