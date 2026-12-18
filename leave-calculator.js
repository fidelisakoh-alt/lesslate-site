'use strict';
// Leave time calculator for /what-time-should-i-leave/.
// Arithmetic only. Nothing is stored or sent, and no other host is contacted.
(function () {
  const form = document.querySelector('#leave-calculator');
  const panel = document.querySelector('#leave-panel');
  const clock = document.querySelector('#leave-clock');
  const when = document.querySelector('#leave-when');
  const steps = document.querySelector('#leave-steps');
  const error = document.querySelector('#leave-error');
  const cta = document.querySelector('#leave-cta');
  if (!form || !panel || !clock || !when || !steps || !error || !cta) return;

  const arrivalInput = form.querySelector('#arrival');
  const minuteInputs = [
    [form.querySelector('#early'), 'check-in or parking'],
    [form.querySelector('#journey'), 'the journey'],
    [form.querySelector('#ready'), 'getting ready'],
    [form.querySelector('#margin'), 'the margin'],
  ];
  if (!arrivalInput || minuteInputs.some(([input]) => !input)) return;

  const DAY = 24 * 60;
  const MAX_MINUTES = 7 * DAY;

  function readArrival(value) {
    const match = /^(\d{1,2}):(\d{2})/.exec(value);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  // An empty box counts as zero so clearing a field does not blank the result.
  function readMinutes(input) {
    const raw = input.value.trim();
    if (raw === '') return 0;
    if (!/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    if (n > MAX_MINUTES) return null;
    return n;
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
    const hours = Math.floor(mins / 60);
    const minutes = mins % 60;
    const clockText = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    return { clockText, phrase: dayPhrase(offset) };
  }

  function amount(n) {
    return n === 1 ? '1 minute' : `${n} minutes`;
  }

  function timeSpan(clockText) {
    const span = document.createElement('span');
    span.className = 'time';
    span.textContent = clockText;
    return span;
  }

  function setCta(clockText) {
    cta.replaceChildren();
    if (!clockText) {
      cta.textContent = 'Get LessLate on the App Store';
      return;
    }
    cta.append('Set an alarm for ');
    cta.append(timeSpan(clockText));
    cta.append(' with LessLate');
  }

  function render() {
    const arrival = readArrival(arrivalInput.value);
    const parts = minuteInputs.map(([input]) => readMinutes(input));
    arrivalInput.setAttribute('aria-invalid', arrival === null ? 'true' : 'false');
    minuteInputs.forEach(([input], i) => input.setAttribute('aria-invalid', parts[i] === null ? 'true' : 'false'));

    if (arrival === null || parts.some(n => n === null)) {
      panel.classList.add('is-invalid');
      clock.textContent = '';
      when.textContent = '';
      steps.replaceChildren();
      error.hidden = false;
      error.textContent = 'Enter an arrival time, and whole minutes from 0 up to 7 days.';
      setCta(null);
      return;
    }

    panel.classList.remove('is-invalid');
    error.hidden = true;
    error.textContent = '';

    let cursor = arrival;
    const start = place(cursor);
    steps.replaceChildren();
    const startItem = document.createElement('li');
    startItem.append('Start at ');
    startItem.append(timeSpan(start.clockText));
    startItem.append('.');
    steps.append(startItem);

    minuteInputs.forEach(([, label], i) => {
      cursor -= parts[i];
      const placed = place(cursor);
      const item = document.createElement('li');
      item.append(`Minus ${amount(parts[i])} for ${label}: `);
      item.append(timeSpan(placed.clockText));
      item.append(placed.phrase ? `, ${placed.phrase}.` : '.');
      steps.append(item);
    });

    const result = place(cursor);
    clock.textContent = result.clockText;
    when.textContent = result.phrase;
    setCta(result.clockText);
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', event => event.preventDefault());
  render();
}());
