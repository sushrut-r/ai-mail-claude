'use strict';

/* ============================================
   CALENDAR MODULE — Event Management
   ============================================ */
const CalendarModule = (() => {
  let events = [];
  let currentDate = new Date();

  const init = () => {
    events = Storage.get('calendar_events', []);
    // Seed from demo emails
    seedFromEmails();
  };

  const seedFromEmails = () => {
    const emails = EmailManager.getAll();
    const existingIds = new Set(events.map(e => e.sourceId));

    emails.forEach(email => {
      if (existingIds.has(email.id)) return;
      const meeting = AI.detectMeeting(email);
      const deadline = AI.detectDeadline(email);

      if (meeting && meeting.date) {
        addEvent({
          id: 'cal_meet_' + email.id,
          title: meeting.title,
          date: meeting.date,
          time: meeting.time || '',
          type: 'meeting',
          color: 'var(--color-primary)',
          sourceId: email.id,
          link: meeting.link,
          description: 'Meeting from: ' + email.subject,
        });
      }

      if (deadline && deadline.primaryDate) {
        addEvent({
          id: 'cal_dead_' + email.id,
          title: 'Deadline: ' + email.subject.slice(0, 40),
          date: deadline.primaryDate,
          time: deadline.primaryTime || '',
          type: 'deadline',
          color: 'var(--color-danger)',
          sourceId: email.id,
          description: 'Deadline from: ' + email.subject,
        });
      }
    });
  };

  const addEvent = (event) => {
    // Prevent duplicates
    if (!events.find(e => e.id === event.id)) {
      events.push({ id: event.id || 'evt_' + Date.now(), createdAt: new Date().toISOString(), ...event });
      saveEvents();
    }
  };

  const removeEvent = (id) => {
    events = events.filter(e => e.id !== id);
    saveEvents();
  };

  const updateEvent = (id, updates) => {
    const idx = events.findIndex(e => e.id === id);
    if (idx >= 0) { events[idx] = { ...events[idx], ...updates }; saveEvents(); }
  };

  const getEvents = () => events;

  const getEventsForMonth = (year, month) => {
    return events.filter(e => {
      const keywords = ['august', 'september', 'october', 'november', 'december', 'january', 'february', 'march', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'today', 'tomorrow'];
      // Try to match date string
      const dateStr = (e.date || '').toLowerCase();
      return keywords.some(k => dateStr.includes(k)) || dateStr.includes(String(year)) || dateStr.includes(String(month + 1).padStart(2, '0'));
    });
  };

  const getUpcomingEvents = (limit = 5) => {
    return events.slice(0, limit);
  };

  const saveEvents = () => {
    Storage.set('calendar_events', events);
  };

  const renderCalendar = (container, year, month) => {
    if (!container) return;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });

    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = `<div class="calendar-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
      <button class="btn btn-ghost btn-sm" id="cal-prev" aria-label="Previous month">◀</button>
      <h3 style="font-size:var(--text-base);font-weight:700">${monthName} ${year}</h3>
      <button class="btn btn-ghost btn-sm" id="cal-next" aria-label="Next month">▶</button>
    </div>`;

    html += '<div class="calendar-grid" role="grid">';
    dayLabels.forEach(d => { html += `<div class="calendar-day-label" role="columnheader">${d}</div>`; });

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) html += '<div class="calendar-day other-month" role="gridcell"></div>';

    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = today.getDate() === d && today.getMonth() === month && today.getFullYear() === year;
      const hasEvent = events.some(e => (e.date || '').includes(String(d)));
      html += `<div class="calendar-day${isToday ? ' today' : ''}${hasEvent ? ' has-event' : ''}" role="gridcell" data-day="${d}" tabindex="0" aria-label="${monthName} ${d}${isToday ? ' (today)' : ''}${hasEvent ? ', has event' : ''}">${d}</div>`;
    }
    html += '</div>';

    container.innerHTML = html;

    // Bind navigation
    container.querySelector('#cal-prev')?.addEventListener('click', () => {
      if (month === 0) { month = 11; year--; } else month--;
      currentDate = new Date(year, month);
      renderCalendar(container, year, month);
    });
    container.querySelector('#cal-next')?.addEventListener('click', () => {
      if (month === 11) { month = 0; year++; } else month++;
      currentDate = new Date(year, month);
      renderCalendar(container, year, month);
    });

    // Day click
    container.querySelectorAll('.calendar-day[data-day]').forEach(el => {
      el.addEventListener('click', () => {
        container.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
        el.classList.add('selected');
        const day = el.dataset.day;
        document.dispatchEvent(new CustomEvent('calendarDayClicked', { detail: { day, month, year } }));
      });
    });
  };

  const getCurrentDate = () => currentDate;

  return { init, addEvent, removeEvent, updateEvent, getEvents, getEventsForMonth, getUpcomingEvents, renderCalendar, getCurrentDate };
})();

window.CalendarModule = CalendarModule;
