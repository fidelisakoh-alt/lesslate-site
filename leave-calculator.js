'use strict';
// Leave time calculator for /what-time-should-i-leave/.
// The sum stays in the browser. Nothing is saved, and no other host is contacted.
(function () {
  const form = document.querySelector('#leave-calculator');
  const panel = document.querySelector('#leave-panel');
  const clock = document.querySelector('#leave-clock');
  const when = document.querySelector('#leave-when');
  const summary = document.querySelector('#leave-summary');
  const rows = document.querySelector('#leave-rows');
  const error = document.querySelector('#leave-error');
  const cta = document.querySelector('#leave-cta');
  if (!form || !panel || !clock || !when || !summary || !rows || !error || !cta) return;

  const arrivalInput = form.querySelector('#arrival');
  const parts = [
    [form.querySelector('#journey'), 'Journey'],
    [form.querySelector('#door'), 'Getting out the door'],
    [form.querySelector('#parking'), 'Parking or check-in'],
    [form.querySelector('#buffer'), 'Extra buffer'],
  ];
  if (!arrivalInput || parts.some(([input]) => !input)) return;

  const DAY = 24 * 60;
  const MAX_MINUTES = 7 * DAY;

  function readArrival(value) {
    const match = /^(\d{1,2}):(\d{2})/.exec(value);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return { minutes: hours * 60 + minutes, clockText: clockText(hours * 60 + minutes) };
  }

  function readMinutes(input) {
    const raw = input.value.trim();
    if (raw === '') return 0;
    if (!/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    if (n > MAX_MINUTES) return null;
    return n;
  }

  function clockText(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function dayPhrase(offset) {
    if (offset === -1) return 'the day before';
    if (offset < -1) return `${-offset} days before`;
    return '';
  }

  function place(totalMinutes) {
    let offset = 0;
    let mins = totalMinutes;
    while (mins < 0) {
      mins += DAY;
      offset -= 1;
    }
    return { clockText: clockText(mins), phrase: dayPhrase(offset) };
  }

  function timeSpan(value) {
    const span = document.createElement('span');
    span.className = 'time';
    span.textContent = value;
    return span;
  }

  function setCta(value) {
    cta.replaceChildren();
    if (!value) {
      cta.textContent = 'Get LessLate';
      return;
    }
    cta.append('Set an alarm for ');
    cta.append(timeSpan(value));
    cta.append(' with LessLate');
  }

  function setSummary(total, arrivalClock) {
    summary.replaceChildren();
    summary.append(`${total === 1 ? '1 minute' : `${total} minutes`} before `);
    summary.append(timeSpan(arrivalClock));
  }

  function setRows(values) {
    rows.replaceChildren();
    values.forEach(([n, label]) => {
      if (!n) return;
      const row = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = n === 1 ? '1 min' : `${n} min`;
      row.append(term, detail);
      rows.append(row);
    });
  }

  function render() {
    const arrival = readArrival(arrivalInput.value);
    const minutes = parts.map(([input]) => readMinutes(input));
    arrivalInput.setAttribute('aria-invalid', arrival === null ? 'true' : 'false');
    parts.forEach(([input], i) => input.setAttribute('aria-invalid', minutes[i] === null ? 'true' : 'false'));

    if (arrival === null || minutes.some(n => n === null)) {
      panel.classList.add('is-invalid');
      clock.textContent = '';
      when.textContent = '';
      summary.replaceChildren();
      rows.replaceChildren();
      error.hidden = false;
      error.textContent = 'Enter when you need to arrive, and use whole minutes.';
      setCta(null);
      return;
    }

    panel.classList.remove('is-invalid');
    error.hidden = true;
    error.textContent = '';

    const total = minutes.reduce((sum, n) => sum + n, 0);
    const result = place(arrival.minutes - total);
    clock.textContent = result.clockText;
    when.textContent = result.phrase;
    setSummary(total, arrival.clockText);
    setRows(minutes.map((n, i) => [n, parts[i][1]]));
    setCta(result.clockText);
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', event => event.preventDefault());
  render();
}());
