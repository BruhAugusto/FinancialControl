// ═══════════════════════════════════════════════════════════════
// MÓDULO PATRIMÔNIO — Evolução Patrimonial Integrada
// ═══════════════════════════════════════════════════════════════

const Patrimonio = (() => {
  const STORAGE_KEY = 'dwis_patrimonio_data';
  let state = { entries: [] };

  // ─── Persistence ───
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state = JSON.parse(raw);
    } catch (e) {
      state = { entries: [] };
    }
  }

  // ─── Utilities ───
  function fmt(value) {
    return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function monthLabel(isoStr) {
    const d = new Date(isoStr);
    return d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
  }

  function monthKey(isoStr) {
    const d = new Date(isoStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ─── CashFlow Integration ───
  function getInvestmentsFromCashflow() {
    try {
      const cats = CashFlow.expensesByCategory();
      return cats.investimento || 0;
    } catch (e) {
      return 0;
    }
  }

  // ─── Entry Management ───
  function addEntry(totalValue, contribution, returnValue, month) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const date = month ? new Date(month + '-01').toISOString() : new Date().toISOString();

    // Calculate growth relative to previous entry
    const sorted = getSorted();
    const prevEntry = sorted.length > 0 ? sorted[sorted.length - 1] : null;
    const prevTotal = prevEntry ? prevEntry.totalValue : 0;
    const growth = prevTotal > 0 ? ((totalValue - prevTotal) / prevTotal) * 100 : 0;

    const entry = {
      id,
      totalValue: parseFloat(totalValue) || 0,
      contribution: parseFloat(contribution) || 0,
      returnValue: parseFloat(returnValue) || 0,
      growth,
      date,
      monthKey: monthKey(date),
    };

    // Prevent duplicate months — replace if same month exists
    state.entries = state.entries.filter(e => e.monthKey !== entry.monthKey);
    state.entries.push(entry);
    save();
    return entry;
  }

  function removeEntry(id) {
    state.entries = state.entries.filter(e => e.id !== id);
    // Recalculate growth for remaining entries
    recalcGrowth();
    save();
  }

  function recalcGrowth() {
    const sorted = getSorted();
    sorted.forEach((entry, i) => {
      if (i === 0) {
        entry.growth = 0;
      } else {
        const prev = sorted[i - 1].totalValue;
        entry.growth = prev > 0 ? ((entry.totalValue - prev) / prev) * 100 : 0;
      }
    });
  }

  function getSorted() {
    return [...state.entries].sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  // ─── Calculations ───
  function currentPatrimony() {
    const sorted = getSorted();
    return sorted.length > 0 ? sorted[sorted.length - 1].totalValue : 0;
  }

  function totalContributions() {
    return state.entries.reduce((s, e) => s + e.contribution, 0);
  }

  function totalReturns() {
    return state.entries.reduce((s, e) => s + e.returnValue, 0);
  }

  function currentGrowth() {
    const sorted = getSorted();
    if (sorted.length < 2) return 0;
    const first = sorted[0].totalValue;
    const last = sorted[sorted.length - 1].totalValue;
    return first > 0 ? ((last - first) / first) * 100 : 0;
  }

  function avgMonthlyGrowth() {
    const sorted = getSorted();
    if (sorted.length < 2) return 0;
    const growths = sorted.slice(1).map(e => e.growth);
    return growths.reduce((s, g) => s + g, 0) / growths.length;
  }

  // ─── Charts ───
  function drawGrowthChart(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const container = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = 220;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const sorted = getSorted();

    if (sorted.length === 0) {
      ctx.fillStyle = '#5a7a5a';
      ctx.font = '500 14px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Adicione entradas mensais para visualizar', w / 2, h / 2);
      return;
    }

    const values = sorted.map(e => e.totalValue);
    const maxVal = Math.max(...values) * 1.1 || 1;
    const minVal = Math.min(0, ...values);
    const range = maxVal - minVal || 1;
    const padL = 16, padR = 16, padT = 20, padB = 36;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;

    const getX = i => padL + (sorted.length === 1 ? chartW / 2 : (i / (sorted.length - 1)) * chartW);
    const getY = v => padT + (1 - (v - minVal) / range) * chartH;

    // Grid lines
    const gridLines = 4;
    ctx.strokeStyle = '#1e2e1e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridLines; i++) {
      const y = padT + (i / gridLines) * chartH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      // Grid labels
      const val = maxVal - (i / gridLines) * range;
      ctx.fillStyle = '#3a5a3a';
      ctx.font = '500 9px Inter';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      if (val >= 1000) {
        ctx.fillText((val / 1000).toFixed(0) + 'k', padL - 4, y);
      }
    }

    if (sorted.length === 1) {
      // Single point
      const x = getX(0);
      const y = getY(values[0]);
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34,197,94,0.15)';
      ctx.fill();
    } else {
      // Gradient fill
      const gradient = ctx.createLinearGradient(0, padT, 0, h - padB);
      gradient.addColorStop(0, 'rgba(34, 197, 94, 0.3)');
      gradient.addColorStop(0.6, 'rgba(34, 197, 94, 0.08)');
      gradient.addColorStop(1, 'rgba(34, 197, 94, 0.0)');

      ctx.beginPath();
      ctx.moveTo(getX(0), getY(values[0]));
      for (let i = 1; i < values.length; i++) {
        const px = getX(i - 1), py = getY(values[i - 1]);
        const cx = getX(i), cy = getY(values[i]);
        const cpx = (px + cx) / 2;
        ctx.bezierCurveTo(cpx, py, cpx, cy, cx, cy);
      }
      ctx.lineTo(getX(values.length - 1), h - padB);
      ctx.lineTo(getX(0), h - padB);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Line
      ctx.beginPath();
      ctx.moveTo(getX(0), getY(values[0]));
      for (let i = 1; i < values.length; i++) {
        const px = getX(i - 1), py = getY(values[i - 1]);
        const cx = getX(i), cy = getY(values[i]);
        const cpx = (px + cx) / 2;
        ctx.bezierCurveTo(cpx, py, cpx, cy, cx, cy);
      }
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Data points
      values.forEach((v, i) => {
        const x = getX(i);
        const y = getY(v);
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#22c55e';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34,197,94,0.15)';
        ctx.fill();
      });

      // Last point glow
      const lastX = getX(values.length - 1);
      const lastY = getY(values[values.length - 1]);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lastX, lastY, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(74,222,128,0.2)';
      ctx.fill();
    }

    // Month labels
    ctx.fillStyle = '#5a7a5a';
    ctx.font = '500 10px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    sorted.forEach((entry, i) => {
      const x = getX(i);
      const label = monthLabel(entry.date);
      ctx.fillText(label, x, h - padB + 8);
    });
  }

  function drawContributionVsReturn(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const container = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = 120;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const sorted = getSorted();
    if (sorted.length === 0) return;

    const maxVal = Math.max(
      ...sorted.map(e => Math.max(e.contribution, e.returnValue)),
      1
    );
    const padL = 8, padR = 8, padB = 28, padT = 8;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const barGroupW = Math.min(chartW / sorted.length, 60);
    const barW = (barGroupW - 8) / 2;
    const offsetX = (chartW - barGroupW * sorted.length) / 2;

    sorted.forEach((entry, i) => {
      const groupX = padL + offsetX + i * barGroupW;
      const contribH = (entry.contribution / maxVal) * chartH;
      const returnH = (entry.returnValue / maxVal) * chartH;

      // Contribution bar
      roundRectFill(ctx, groupX, padT + chartH - contribH, barW, contribH, 4, '#22c55e');
      // Return bar
      roundRectFill(ctx, groupX + barW + 4, padT + chartH - returnH, barW, returnH, 4, '#a855f7');

      // Month label
      ctx.fillStyle = '#5a7a5a';
      ctx.font = '500 9px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const lbl = new Date(entry.date).toLocaleDateString('pt-BR', { month: 'short' });
      ctx.fillText(lbl, groupX + barGroupW / 2 - 2, h - padB + 6);
    });
  }

  function roundRectFill(ctx, x, y, w, h, r, color) {
    if (h < 1) h = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  // ─── UI Rendering ───
  function renderAll() {
    renderKPIs();
    renderTimeline();
    drawGrowthChart('ptGrowthChart');
    drawContributionVsReturn('ptContribChart');
    renderCashflowLink();
  }

  function renderKPIs() {
    const el = (id, val) => {
      const e = document.getElementById(id);
      if (e) e.textContent = val;
    };

    el('ptKpiPatrimonio', fmt(currentPatrimony()));
    el('ptKpiGrowth', currentGrowth().toFixed(1) + '%');
    el('ptKpiContrib', fmt(totalContributions()));
    el('ptKpiReturn', fmt(totalReturns()));
    el('ptKpiAvgGrowth', avgMonthlyGrowth().toFixed(1) + '% / mês');

    // Growth color
    const growthEl = document.getElementById('ptKpiGrowth');
    if (growthEl) {
      const card = growthEl.closest('.pt-kpi-card');
      if (card) {
        card.classList.toggle('negative', currentGrowth() < 0);
      }
    }
  }

  function renderTimeline() {
    const container = document.getElementById('ptTimeline');
    if (!container) return;

    const sorted = getSorted();

    if (sorted.length === 0) {
      container.innerHTML = `<div class="cf-empty-state">
        <span class="material-symbols-rounded" style="font-size:36px;color:var(--accent-green);opacity:0.3">timeline</span>
        <p>Adicione entradas mensais para ver o histórico</p>
      </div>`;
      return;
    }

    container.innerHTML = sorted.slice().reverse().map(entry => {
      const growthColor = entry.growth >= 0 ? '#22c55e' : '#ef4444';
      const growthIcon = entry.growth >= 0 ? 'arrow_upward' : 'arrow_downward';
      return `
      <div class="pt-timeline-item">
        <div class="pt-tl-dot" style="background:${growthColor}"></div>
        <div class="pt-tl-content">
          <div class="pt-tl-header">
            <span class="pt-tl-month">${monthLabel(entry.date)}</span>
            <span class="pt-tl-growth" style="color:${growthColor}">
              <span class="material-symbols-rounded" style="font-size:14px">${growthIcon}</span>
              ${entry.growth >= 0 ? '+' : ''}${entry.growth.toFixed(1)}%
            </span>
            <button class="cf-entry-del" onclick="Patrimonio.removeEntry('${entry.id}');Patrimonio.renderAll()">
              <span class="material-symbols-rounded" style="font-size:14px">close</span>
            </button>
          </div>
          <div class="pt-tl-details">
            <div class="pt-tl-stat">
              <span class="pt-tl-label">Patrimônio</span>
              <span class="pt-tl-value">${fmt(entry.totalValue)}</span>
            </div>
            <div class="pt-tl-stat">
              <span class="pt-tl-label">Aporte</span>
              <span class="pt-tl-value" style="color:#22c55e">${fmt(entry.contribution)}</span>
            </div>
            <div class="pt-tl-stat">
              <span class="pt-tl-label">Retorno</span>
              <span class="pt-tl-value" style="color:#a855f7">${fmt(entry.returnValue)}</span>
            </div>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  function renderCashflowLink() {
    const el = document.getElementById('ptCashflowInvest');
    if (!el) return;
    const invest = getInvestmentsFromCashflow();
    el.textContent = fmt(invest);
  }

  // ─── Form Handlers ───
  let datePicker = null;

  function setupForms() {
    const form = document.getElementById('ptEntryForm');
    if (!form) return;

    // Initialize custom DatePicker
    datePicker = DatePicker.create('ptInputMonth', {
      mode: 'full',
      onSelect: (data) => {
        // Optional: could auto-focus next field
      }
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const totalEl = document.getElementById('ptInputTotal');
      const contribEl = document.getElementById('ptInputContrib');
      const returnEl = document.getElementById('ptInputReturn');

      const total = parseFloat(totalEl.value);
      if (!total || total <= 0) return;

      // Get month from DatePicker (value is "YYYY-MM-DD" or "YYYY-MM")
      const dateVal = datePicker ? datePicker.getValue() : null;
      const monthVal = dateVal ? dateVal.substring(0, 7) : null;

      addEntry(
        total,
        contribEl.value || 0,
        returnEl.value || 0,
        monthVal
      );

      totalEl.value = '';
      contribEl.value = '';
      returnEl.value = '';
      if (datePicker) datePicker.clear();
      totalEl.focus();

      renderAll();
      showToast('Registro patrimonial salvo!');
    });

    // Auto-fill contribution from cashflow
    const autoBtn = document.getElementById('ptAutoFillBtn');
    if (autoBtn) {
      autoBtn.addEventListener('click', () => {
        const invest = getInvestmentsFromCashflow();
        const contribEl = document.getElementById('ptInputContrib');
        if (contribEl && invest > 0) {
          contribEl.value = invest.toFixed(2);
          showToast(`Aporte de ${fmt(invest)} importado do Fluxo de Caixa`);
        } else {
          showToast('Nenhum investimento encontrado no Fluxo de Caixa');
        }
      });
    }
  }

  function showToast(msg) {
    const existing = document.querySelector('.cf-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'cf-toast cf-toast-positive';
    toast.textContent = msg;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ─── Init ───
  function init() {
    load();
    setupForms();
    renderAll();

    window.addEventListener('resize', () => {
      drawGrowthChart('ptGrowthChart');
      drawContributionVsReturn('ptContribChart');
    });
  }

  return { init, renderAll, removeEntry };
})();

