// ═══════════════════════════════════════════════════════════════
// MÓDULO FLUXO DE CAIXA — AI-Powered Cash Flow Management
// ═══════════════════════════════════════════════════════════════

const CashFlow = (() => {
  // ─── State ───
  const STORAGE_KEY = 'dwis_cashflow_data';
  let state = { income: [], expenses: [] };

  // ─── AI Category Engine ───
  const CATEGORY_RULES = {
    fixo: {
      keywords: ['aluguel','rent','mortgage','hipoteca','condomínio','condominio','internet','telefone','phone',
        'plano','seguro','insurance','escola','faculdade','financiamento','prestação','prestacao',
        'luz','água','agua','gás','gas','energia','water','electricity','assinatura','subscription',
        'netflix','spotify','gym','academia','mensalidade','parcela','iptu','ipva'],
      label: 'Fixo',
      color: '#22c55e',
      icon: 'lock'
    },
    variavel: {
      keywords: ['mercado','supermercado','grocery','restaurante','restaurant','comida','food','delivery',
        'ifood','uber','transporte','gasolina','combustível','combustivel','fuel','roupa','clothes',
        'shopping','lazer','entertainment','cinema','bar','café','cafe','farmácia','farmacia',
        'pharmacy','presente','gift','viagem','travel','festa','party','manutenção','manutencao',
        'repair','limpeza','beleza','beauty','cabelo','barbeiro','pet','veterinário','veterinario'],
      label: 'Variável',
      color: '#f97316',
      icon: 'swap_horiz'
    },
    investimento: {
      keywords: ['investimento','investment','ação','acao','ações','acoes','stock','fundo','fund','etf',
        'cdb','tesouro','treasury','poupança','poupanca','savings','crypto','bitcoin','renda fixa',
        'renda variável','renda variavel','fii','dividendo','dividend','aporte','previdência',
        'previdencia','reserva','emergency','lci','lca','debenture','coe','cdi'],
      label: 'Investimento',
      color: '#3b82f6',
      icon: 'trending_up'
    }
  };

  function aiCategorize(description) {
    const desc = description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let bestMatch = 'variavel';
    let bestScore = 0;

    for (const [cat, rule] of Object.entries(CATEGORY_RULES)) {
      for (const kw of rule.keywords) {
        const kwNorm = kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (desc.includes(kwNorm)) {
          const score = kwNorm.length;
          if (score > bestScore) {
            bestScore = score;
            bestMatch = cat;
          }
        }
      }
    }
    return bestMatch;
  }

  function getCategoryInfo(cat) {
    return CATEGORY_RULES[cat] || CATEGORY_RULES.variavel;
  }

  // ─── Persistence ───
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state = JSON.parse(raw);
    } catch(e) {
      state = { income: [], expenses: [] };
    }
  }

  // ─── Calculations ───
  function totalIncome() {
    return state.income.reduce((s, i) => s + i.amount, 0);
  }

  function totalExpenses() {
    return state.expenses.reduce((s, e) => s + e.amount, 0);
  }

  function netSavings() {
    return totalIncome() - totalExpenses();
  }

  function expensesByCategory() {
    const cats = { fixo: 0, variavel: 0, investimento: 0 };
    state.expenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + e.amount; });
    return cats;
  }

  function categoryPercentages() {
    const total = totalExpenses();
    if (total === 0) return { fixo: 0, variavel: 0, investimento: 0 };
    const cats = expensesByCategory();
    return {
      fixo: (cats.fixo / total) * 100,
      variavel: (cats.variavel / total) * 100,
      investimento: (cats.investimento / total) * 100
    };
  }

  // ─── Entry Management ───
  function addIncome(description, amount) {
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2,6),
      description,
      amount: Math.abs(parseFloat(amount)) || 0,
      date: new Date().toISOString(),
    };
    state.income.push(entry);
    save();
    return entry;
  }

  function addExpense(description, amount, manualCategory) {
    const category = manualCategory || aiCategorize(description);
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2,6),
      description,
      amount: Math.abs(parseFloat(amount)) || 0,
      category,
      aiSuggested: !manualCategory,
      date: new Date().toISOString(),
    };
    state.expenses.push(entry);
    save();
    return entry;
  }

  function removeIncome(id) {
    state.income = state.income.filter(i => i.id !== id);
    save();
  }

  function removeExpense(id) {
    state.expenses = state.expenses.filter(e => e.id !== id);
    save();
  }

  // ─── Charts ───
  function drawExpenseDonut(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const size = 200;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2, r = 75, lineWidth = 24;
    const cats = expensesByCategory();
    const total = totalExpenses();

    ctx.clearRect(0, 0, size, size);

    if (total === 0) {
      // Empty state ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#1e2e1e';
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      // Center text
      ctx.fillStyle = '#5a7a5a';
      ctx.font = '600 14px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Sem dados', cx, cy);
      return;
    }

    const segments = [
      { value: cats.fixo, color: '#22c55e' },
      { value: cats.variavel, color: '#f97316' },
      { value: cats.investimento, color: '#3b82f6' }
    ].filter(s => s.value > 0);

    let startAngle = -Math.PI / 2;
    const gap = segments.length > 1 ? 0.05 : 0;

    segments.forEach(seg => {
      const sliceAngle = (seg.value / total) * (2 * Math.PI) - gap;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      startAngle += sliceAngle + gap;
    });

    // Center total
    ctx.fillStyle = '#e8f5e8';
    ctx.font = '800 20px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatCurrency(total), cx, cy - 8);
    ctx.fillStyle = '#5a7a5a';
    ctx.font = '500 10px Inter';
    ctx.fillText('Total Gastos', cx, cy + 10);
  }

  function drawComparisonBar(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.parentElement.clientWidth;
    const h = 64;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cats = expensesByCategory();
    const gastos = cats.fixo + cats.variavel;
    const invest = cats.investimento;
    const maxVal = Math.max(gastos, invest, 1);
    const barH = 20;
    const padding = 10;
    const maxBarW = w - 120;

    // Gastos bar
    const gastosW = Math.max((gastos / maxVal) * maxBarW, 4);
    ctx.fillStyle = '#5a7a5a';
    ctx.font = '600 11px Inter';
    ctx.textBaseline = 'middle';
    ctx.fillText('Gastos', 0, padding + barH / 2);

    const barStartX = 80;
    // Background
    ctx.fillStyle = '#1e2e1e';
    roundRect(ctx, barStartX, padding, maxBarW, barH, 6);
    ctx.fill();
    // Fill
    ctx.fillStyle = '#f97316';
    roundRect(ctx, barStartX, padding, gastosW, barH, 6);
    ctx.fill();

    // Investimento bar
    const investW = Math.max((invest / maxVal) * maxBarW, 4);
    const y2 = padding + barH + 10;
    ctx.fillStyle = '#5a7a5a';
    ctx.font = '600 11px Inter';
    ctx.fillText('Investimento', 0, y2 + barH / 2);

    ctx.fillStyle = '#1e2e1e';
    roundRect(ctx, barStartX, y2, maxBarW, barH, 6);
    ctx.fill();
    ctx.fillStyle = '#3b82f6';
    roundRect(ctx, barStartX, y2, investW, barH, 6);
    ctx.fill();

    // Values
    ctx.fillStyle = '#e8f5e8';
    ctx.font = '700 11px Inter';
    ctx.textAlign = 'left';
    ctx.fillText(formatCurrency(gastos), barStartX + gastosW + 8, padding + barH / 2);
    ctx.fillText(formatCurrency(invest), barStartX + investW + 8, y2 + barH / 2);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ─── Utilities ───
  function formatCurrency(value) {
    return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(isoStr) {
    const d = new Date(isoStr);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  // ─── UI Rendering ───
  function renderAll() {
    renderKPIs();
    renderIncomeList();
    renderExpenseList();
    drawExpenseDonut('cfDonutChart');
    drawComparisonBar('cfCompBar');
    renderCategoryBreakdown();
  }

  function renderKPIs() {
    const inc = totalIncome();
    const exp = totalExpenses();
    const net = netSavings();

    animateValue('cfKpiIncome', inc);
    animateValue('cfKpiExpenses', exp);
    animateValue('cfKpiSavings', net);

    // Savings indicator
    const savingsEl = document.getElementById('cfKpiSavings');
    if (savingsEl) {
      const card = savingsEl.closest('.cf-kpi-card');
      if (card) {
        card.classList.toggle('negative', net < 0);
        card.classList.toggle('positive', net >= 0);
      }
    }

    // Savings rate
    const rateEl = document.getElementById('cfSavingsRate');
    if (rateEl) {
      const rate = inc > 0 ? ((net / inc) * 100).toFixed(1) : '0.0';
      rateEl.textContent = rate + '% da renda';
    }
  }

  function animateValue(elId, target) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = formatCurrency(target);
  }

  function renderIncomeList() {
    const container = document.getElementById('cfIncomeList');
    if (!container) return;

    if (state.income.length === 0) {
      container.innerHTML = `<div class="cf-empty-state">
        <span class="material-symbols-rounded" style="font-size:32px;color:var(--accent-green);opacity:0.4">account_balance_wallet</span>
        <p>Nenhuma renda adicionada</p>
      </div>`;
      return;
    }

    container.innerHTML = state.income.slice().reverse().map(item => `
      <div class="cf-entry cf-entry-income" data-id="${item.id}">
        <div class="cf-entry-icon" style="background:rgba(34,197,94,0.15);color:#22c55e">
          <span class="material-symbols-rounded" style="font-size:16px">add_circle</span>
        </div>
        <div class="cf-entry-info">
          <span class="cf-entry-desc">${escapeHtml(item.description)}</span>
          <span class="cf-entry-date">${formatDate(item.date)}</span>
        </div>
        <span class="cf-entry-amount positive">+${formatCurrency(item.amount)}</span>
        <button class="cf-entry-del" onclick="CashFlow.removeIncome('${item.id}');CashFlow.renderAll()">
          <span class="material-symbols-rounded" style="font-size:14px">close</span>
        </button>
      </div>
    `).join('');
  }

  function renderExpenseList() {
    const container = document.getElementById('cfExpenseList');
    if (!container) return;

    if (state.expenses.length === 0) {
      container.innerHTML = `<div class="cf-empty-state">
        <span class="material-symbols-rounded" style="font-size:32px;color:var(--accent-orange);opacity:0.4">receipt_long</span>
        <p>Nenhum gasto adicionado</p>
      </div>`;
      return;
    }

    container.innerHTML = state.expenses.slice().reverse().map(item => {
      const catInfo = getCategoryInfo(item.category);
      return `
      <div class="cf-entry cf-entry-expense" data-id="${item.id}">
        <div class="cf-entry-icon" style="background:${catInfo.color}22;color:${catInfo.color}">
          <span class="material-symbols-rounded" style="font-size:16px">${catInfo.icon}</span>
        </div>
        <div class="cf-entry-info">
          <span class="cf-entry-desc">${escapeHtml(item.description)}</span>
          <div class="cf-entry-meta">
            <span class="cf-cat-badge" style="background:${catInfo.color}22;color:${catInfo.color};border:1px solid ${catInfo.color}44">
              ${catInfo.label}
            </span>
            ${item.aiSuggested ? '<span class="cf-ai-badge">🤖 IA</span>' : ''}
            <span class="cf-entry-date">${formatDate(item.date)}</span>
          </div>
        </div>
        <span class="cf-entry-amount negative">-${formatCurrency(item.amount)}</span>
        <button class="cf-entry-del" onclick="CashFlow.removeExpense('${item.id}');CashFlow.renderAll()">
          <span class="material-symbols-rounded" style="font-size:14px">close</span>
        </button>
      </div>`;
    }).join('');
  }

  function renderCategoryBreakdown() {
    const container = document.getElementById('cfCategoryBreakdown');
    if (!container) return;
    const pcts = categoryPercentages();
    const cats = expensesByCategory();

    container.innerHTML = Object.entries(CATEGORY_RULES).map(([key, rule]) => {
      const pct = pcts[key] || 0;
      const val = cats[key] || 0;
      return `
      <div class="cf-cat-row">
        <div class="cf-cat-row-header">
          <span class="cf-cat-dot" style="background:${rule.color}"></span>
          <span class="cf-cat-name">${rule.label}</span>
          <span class="cf-cat-pct">${pct.toFixed(1)}%</span>
          <span class="cf-cat-val">${formatCurrency(val)}</span>
        </div>
        <div class="cf-cat-bar-bg">
          <div class="cf-cat-bar-fill" style="width:${pct}%;background:${rule.color}"></div>
        </div>
      </div>`;
    }).join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ─── Form Handlers ───
  function setupForms() {
    // Income form
    const incomeForm = document.getElementById('cfIncomeForm');
    if (incomeForm) {
      incomeForm.addEventListener('submit', e => {
        e.preventDefault();
        const desc = document.getElementById('cfIncomeDesc');
        const amt = document.getElementById('cfIncomeAmt');
        if (!desc.value.trim() || !amt.value) return;
        addIncome(desc.value.trim(), amt.value);
        desc.value = '';
        amt.value = '';
        desc.focus();
        renderAll();
        showToast('Renda adicionada!', 'positive');
      });
    }

    // Expense form
    const expenseForm = document.getElementById('cfExpenseForm');
    if (expenseForm) {
      expenseForm.addEventListener('submit', e => {
        e.preventDefault();
        const desc = document.getElementById('cfExpenseDesc');
        const amt = document.getElementById('cfExpenseAmt');
        const catSelect = document.getElementById('cfExpenseCat');
        if (!desc.value.trim() || !amt.value) return;
        const manualCat = catSelect.value === 'auto' ? null : catSelect.value;
        const entry = addExpense(desc.value.trim(), amt.value, manualCat);

        // Show AI suggestion
        if (entry.aiSuggested) {
          const catInfo = getCategoryInfo(entry.category);
          showToast(`🤖 IA categorizou como "${catInfo.label}"`, 'info');
        } else {
          showToast('Gasto adicionado!', 'neutral');
        }

        desc.value = '';
        amt.value = '';
        catSelect.value = 'auto';
        desc.focus();
        renderAll();
      });

      // Live AI preview
      const descInput = document.getElementById('cfExpenseDesc');
      const aiPreview = document.getElementById('cfAiPreview');
      if (descInput && aiPreview) {
        descInput.addEventListener('input', () => {
          const val = descInput.value.trim();
          if (val.length < 2) {
            aiPreview.style.display = 'none';
            return;
          }
          const catSelect = document.getElementById('cfExpenseCat');
          if (catSelect.value !== 'auto') {
            aiPreview.style.display = 'none';
            return;
          }
          const cat = aiCategorize(val);
          const info = getCategoryInfo(cat);
          aiPreview.style.display = 'flex';
          aiPreview.innerHTML = `<span class="material-symbols-rounded" style="font-size:14px">smart_toy</span> IA sugere: <span class="cf-cat-badge" style="background:${info.color}22;color:${info.color};border:1px solid ${info.color}44">${info.label}</span>`;
        });
      }
    }
  }

  function showToast(msg, type) {
    const existing = document.querySelector('.cf-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `cf-toast cf-toast-${type || 'neutral'}`;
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
      drawComparisonBar('cfCompBar');
    });
  }

  return {
    init,
    renderAll,
    addIncome,
    addExpense,
    removeIncome,
    removeExpense,
    totalIncome,
    totalExpenses,
    netSavings,
    expensesByCategory,
  };
})();
