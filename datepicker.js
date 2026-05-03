// ═══════════════════════════════════════════════════════════════
// CUSTOM DATE PICKER — Premium Dark Theme Calendar
// ═══════════════════════════════════════════════════════════════

const DatePicker = (() => {
  const MONTHS_PT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const MONTHS_FULL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const DAYS_PT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

  let instances = [];

  function create(targetId, options = {}) {
    const target = document.getElementById(targetId);
    if (!target) return null;

    const mode = options.mode || 'full'; // 'full' (day), 'month' (month only)
    const onSelect = options.onSelect || (() => {});

    const now = new Date();
    const state = {
      view: mode === 'month' ? 'months' : 'days', // 'years', 'months', 'days'
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      selectedYear: null,
      selectedMonth: null,
      selectedDay: null,
      isOpen: false,
      yearRangeStart: Math.floor(now.getFullYear() / 12) * 12,
    };

    // Build DOM
    const wrapper = document.createElement('div');
    wrapper.className = 'dp-wrapper';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'dp-trigger';
    trigger.id = targetId + '_trigger';
    trigger.innerHTML = `
      <span class="material-symbols-rounded dp-trigger-icon">calendar_month</span>
      <span class="dp-trigger-text">Selecionar data</span>
      <span class="material-symbols-rounded dp-trigger-arrow">expand_more</span>
    `;

    const dropdown = document.createElement('div');
    dropdown.className = 'dp-dropdown';
    dropdown.id = targetId + '_dropdown';

    // Hidden input to store value
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.id = targetId;
    hidden.name = target.name || targetId;

    wrapper.appendChild(trigger);
    wrapper.appendChild(dropdown);
    wrapper.appendChild(hidden);

    target.parentNode.replaceChild(wrapper, target);

    // ─── Render Functions ───
    function render() {
      if (state.view === 'years') renderYears();
      else if (state.view === 'months') renderMonths();
      else renderDays();
    }

    function renderHeader(title, onPrev, onNext, onTitle) {
      return `
        <div class="dp-header">
          <button type="button" class="dp-nav-btn dp-prev" data-action="prev">
            <span class="material-symbols-rounded">chevron_left</span>
          </button>
          <button type="button" class="dp-title-btn" data-action="title">${title}</button>
          <button type="button" class="dp-nav-btn dp-next" data-action="next">
            <span class="material-symbols-rounded">chevron_right</span>
          </button>
        </div>
      `;
    }

    function renderYears() {
      const start = state.yearRangeStart;
      const end = start + 11;
      let html = renderHeader(`${start} — ${end}`, null, null, null);

      html += '<div class="dp-grid dp-grid-years">';
      for (let y = start; y <= end; y++) {
        const isSelected = y === state.selectedYear;
        const isCurrent = y === new Date().getFullYear();
        let cls = 'dp-cell dp-year-cell';
        if (isSelected) cls += ' dp-selected';
        if (isCurrent && !isSelected) cls += ' dp-today';
        html += `<button type="button" class="${cls}" data-year="${y}">${y}</button>`;
      }
      html += '</div>';

      // Quick actions
      html += `<div class="dp-footer">
        <button type="button" class="dp-footer-btn" data-action="clear">Limpar</button>
        <button type="button" class="dp-footer-btn dp-footer-today" data-action="today">Hoje</button>
      </div>`;

      dropdown.innerHTML = html;
      bindEvents();
    }

    function renderMonths() {
      let html = renderHeader(state.year.toString(), null, null, null);

      html += '<div class="dp-grid dp-grid-months">';
      MONTHS_PT.forEach((m, i) => {
        const isSelected = state.selectedYear === state.year && state.selectedMonth === i;
        const isCurrent = new Date().getFullYear() === state.year && new Date().getMonth() === i;
        let cls = 'dp-cell dp-month-cell';
        if (isSelected) cls += ' dp-selected';
        if (isCurrent && !isSelected) cls += ' dp-today';
        html += `<button type="button" class="${cls}" data-month="${i}">${m}</button>`;
      });
      html += '</div>';

      html += `<div class="dp-footer">
        <button type="button" class="dp-footer-btn" data-action="clear">Limpar</button>
        <button type="button" class="dp-footer-btn dp-footer-today" data-action="today">Este mês</button>
      </div>`;

      dropdown.innerHTML = html;
      bindEvents();
    }

    function renderDays() {
      const title = `${MONTHS_FULL[state.month]} ${state.year}`;
      let html = renderHeader(title, null, null, null);

      // Day labels
      html += '<div class="dp-day-labels">';
      DAYS_PT.forEach(d => {
        html += `<span class="dp-day-label">${d}</span>`;
      });
      html += '</div>';

      // Day grid
      html += '<div class="dp-grid dp-grid-days">';

      const firstDay = new Date(state.year, state.month, 1).getDay();
      const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
      const prevMonthDays = new Date(state.year, state.month, 0).getDate();

      // Previous month trailing days
      for (let i = firstDay - 1; i >= 0; i--) {
        html += `<button type="button" class="dp-cell dp-day-cell dp-other-month" data-day-prev="${prevMonthDays - i}">${prevMonthDays - i}</button>`;
      }

      // Current month days
      const today = new Date();
      for (let d = 1; d <= daysInMonth; d++) {
        const isSelected = state.selectedYear === state.year && state.selectedMonth === state.month && state.selectedDay === d;
        const isToday = today.getFullYear() === state.year && today.getMonth() === state.month && today.getDate() === d;
        let cls = 'dp-cell dp-day-cell';
        if (isSelected) cls += ' dp-selected';
        if (isToday && !isSelected) cls += ' dp-today';
        html += `<button type="button" class="${cls}" data-day="${d}">${d}</button>`;
      }

      // Next month leading days
      const totalCells = firstDay + daysInMonth;
      const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
      for (let i = 1; i <= remaining; i++) {
        html += `<button type="button" class="dp-cell dp-day-cell dp-other-month" data-day-next="${i}">${i}</button>`;
      }

      html += '</div>';

      html += `<div class="dp-footer">
        <button type="button" class="dp-footer-btn" data-action="clear">Limpar</button>
        <button type="button" class="dp-footer-btn dp-footer-today" data-action="today">Hoje</button>
      </div>`;

      dropdown.innerHTML = html;
      bindEvents();
    }

    // ─── Events ───
    function bindEvents() {
      // Header navigation
      const prevBtn = dropdown.querySelector('[data-action="prev"]');
      const nextBtn = dropdown.querySelector('[data-action="next"]');
      const titleBtn = dropdown.querySelector('[data-action="title"]');

      if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); navigate(-1); });
      if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); navigate(1); });
      if (titleBtn) titleBtn.addEventListener('click', (e) => { e.stopPropagation(); zoomOut(); });

      // Year cells
      dropdown.querySelectorAll('[data-year]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.year = parseInt(btn.dataset.year);
          state.view = 'months';
          render();
        });
      });

      // Month cells
      dropdown.querySelectorAll('[data-month]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const m = parseInt(btn.dataset.month);
          if (mode === 'month') {
            selectDate(state.year, m, 1);
          } else {
            state.month = m;
            state.view = 'days';
            render();
          }
        });
      });

      // Day cells
      dropdown.querySelectorAll('[data-day]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectDate(state.year, state.month, parseInt(btn.dataset.day));
        });
      });

      // Previous month days
      dropdown.querySelectorAll('[data-day-prev]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          let m = state.month - 1, y = state.year;
          if (m < 0) { m = 11; y--; }
          selectDate(y, m, parseInt(btn.dataset.dayPrev));
        });
      });

      // Next month days
      dropdown.querySelectorAll('[data-day-next]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          let m = state.month + 1, y = state.year;
          if (m > 11) { m = 0; y++; }
          selectDate(y, m, parseInt(btn.dataset.dayNext));
        });
      });

      // Footer
      dropdown.querySelectorAll('[data-action="clear"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          clearSelection();
        });
      });

      dropdown.querySelectorAll('[data-action="today"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const t = new Date();
          selectDate(t.getFullYear(), t.getMonth(), t.getDate());
        });
      });
    }

    function navigate(direction) {
      if (state.view === 'years') {
        state.yearRangeStart += direction * 12;
      } else if (state.view === 'months') {
        state.year += direction;
      } else {
        state.month += direction;
        if (state.month > 11) { state.month = 0; state.year++; }
        if (state.month < 0) { state.month = 11; state.year--; }
      }
      render();
    }

    function zoomOut() {
      if (state.view === 'days') {
        state.view = 'months';
      } else if (state.view === 'months') {
        state.view = 'years';
        state.yearRangeStart = Math.floor(state.year / 12) * 12;
      }
      render();
    }

    function selectDate(year, month, day) {
      state.selectedYear = year;
      state.selectedMonth = month;
      state.selectedDay = day;
      state.year = year;
      state.month = month;

      // Update hidden input
      if (mode === 'month') {
        hidden.value = `${year}-${String(month + 1).padStart(2, '0')}`;
      } else {
        hidden.value = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }

      // Update trigger text
      updateTriggerText();

      // Close and callback
      close();
      onSelect({
        year, month, day,
        value: hidden.value,
        label: getTriggerLabel(),
      });
    }

    function clearSelection() {
      state.selectedYear = null;
      state.selectedMonth = null;
      state.selectedDay = null;
      hidden.value = '';
      trigger.querySelector('.dp-trigger-text').textContent = 'Selecionar data';
      trigger.classList.remove('dp-has-value');
      close();
      onSelect({ value: '', label: '' });
    }

    function getTriggerLabel() {
      if (state.selectedYear === null) return 'Selecionar data';
      if (mode === 'month') {
        return `${MONTHS_FULL[state.selectedMonth]} ${state.selectedYear}`;
      }
      return `${state.selectedDay} de ${MONTHS_FULL[state.selectedMonth]} ${state.selectedYear}`;
    }

    function updateTriggerText() {
      const text = getTriggerLabel();
      trigger.querySelector('.dp-trigger-text').textContent = text;
      trigger.classList.toggle('dp-has-value', state.selectedYear !== null);
    }

    // ─── Open/Close ───
    function open() {
      if (state.isOpen) return;
      state.isOpen = true;

      // Reset view to appropriate mode
      if (mode === 'month') {
        state.view = 'months';
      } else {
        state.view = 'days';
      }

      render();
      dropdown.classList.add('dp-open');
      trigger.classList.add('dp-active');
    }

    function close() {
      state.isOpen = false;
      dropdown.classList.remove('dp-open');
      trigger.classList.remove('dp-active');
    }

    function toggle() {
      if (state.isOpen) close();
      else open();
    }

    // Trigger click
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!wrapper.contains(e.target)) close();
    });

    // Keyboard nav
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });

    const instance = {
      wrapper,
      open,
      close,
      getValue: () => hidden.value,
      setValue: (year, month, day) => {
        selectDate(year, month, day || 1);
        updateTriggerText();
      },
      clear: clearSelection,
    };

    instances.push(instance);
    return instance;
  }

  return { create };
})();
