/* =========================================
   js/ui.js
   Renderizado de páginas de métodos,
   tablas de iteraciones y navegación SPA
   ========================================= */

"use strict";

// ── Navigation ───────────────────────────────────────────────
const Nav = (() => {
  let current = 'home';

  function go(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));

    const page = document.getElementById('page-' + pageId);
    if (page) {
      page.classList.add('active');
      current = pageId;
    }

    const link = document.querySelector(`.nav-links a[data-page="${pageId}"]`);
    if (link) link.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    document.querySelectorAll('[data-page]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        go(el.dataset.page);
      });
    });
  }

  return { go, init, current: () => current };
})();

// ── Table builder ─────────────────────────────────────────────
function buildTable(rows, columns) {
  // columns: [{key, label, format, cls}]
  const thead = columns.map(c => `<th>${c.label}</th>`).join('');
  const tbody = rows.map(r => {
    const cells = columns.map(c => {
      const val = r[c.key];
      const formatted = c.format ? c.format(val) : (val === undefined ? '—' : val);
      return `<td class="${c.cls || ''}">${formatted}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr>${thead}</tr></thead>
        <tbody>${tbody}</tbody>
      </table>
    </div>`;
}

const fmt6 = v => (v === undefined || v === null || !isFinite(v)) ? '—' : Number(v).toFixed(6);
const fmt4 = v => (v === undefined || v === null || !isFinite(v)) ? '—' : Number(v).toFixed(4);
const fmtE = v => {
  if (v === undefined || v === null) return '—';
  if (!isFinite(v) || v >= 200) return '>200';
  return Number(v).toFixed(6) + '%';
};
const pct = v => fmtE(v);

// ── Result summary box ────────────────────────────────────────
function resultSummary(result, methodName) {
  if (result.error) {
    return `<div class="alert alert-error">⚠ ${result.error}</div>`;
  }
  return `
    <div class="result-box">
      <div class="result-label">${methodName} — Raíz encontrada</div>
      <div class="result-value">x ≈ ${result.root.toFixed(8)}</div>
      <div class="result-meta">
        f(x) ≈ ${MathEngine.eval(window._currentExpr || '', result.root).toFixed(8)} &nbsp;|&nbsp;
        Error: ${result.finalError < 200 ? result.finalError.toFixed(6) + '%' : '—'} &nbsp;|&nbsp;
        Iteraciones: ${result.iterations}
      </div>
    </div>`;
}

// ── Method page setup helper ──────────────────────────────────
function setupMethodPage(config) {
  const {
    pageId,        // 'biseccion'
    methodFn,      // function that returns result
    getParams,     // () => params object
    tableColumns,  // columns for data-table
    chartFnId,     // canvas id for function chart
    chartErrId,    // canvas id for error chart
    resultId,      // div id for result
    tableId,       // div id for table
    btnId,         // solve button id
    methodName,    // display name
    chartColor,    // color for error chart
  } = config;

  const btn = document.getElementById(btnId);
  if (!btn) return;

  btn.addEventListener('click', () => {
    const params = getParams();
    if (!params) return;

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Calculando…';

    setTimeout(() => {
      try {
        const result = methodFn(params);
        window._currentExpr = params.expr;

        // Result box
        document.getElementById(resultId).innerHTML = resultSummary(result, methodName);

        if (!result.error) {
          // Table
          document.getElementById(tableId).innerHTML = buildTable(result.rows, tableColumns);

          // Function chart
          const xMin = params.xMin !== undefined ? params.xMin : (params.xl !== undefined ? params.xl - 1 : params.x0 - 3);
          const xMax = params.xMax !== undefined ? params.xMax : (params.xu !== undefined ? params.xu + 1 : params.x0 + 3);
          ChartUtils.plotFunction(chartFnId, params.expr, xMin, xMax, [result.root]);

          // Error chart
          ChartUtils.plotError(chartErrId, result.rows, methodName, chartColor);
        }
      } catch (err) {
        document.getElementById(resultId).innerHTML =
          `<div class="alert alert-error">⚠ Error inesperado: ${err.message}</div>`;
      }
      btn.disabled = false;
      btn.textContent = 'Calcular';
    }, 30);
  });
}

// ── Bisección page ────────────────────────────────────────────
function initBiseccion() {
  setupMethodPage({
    pageId: 'biseccion',
    methodFn: p => MathEngine.biseccion(p.expr, p.xl, p.xu, p.tol, p.maxIter),
    getParams: () => {
      const expr = document.getElementById('bis-expr').value.trim();
      const xl   = parseFloat(document.getElementById('bis-xl').value);
      const xu   = parseFloat(document.getElementById('bis-xu').value);
      const tol  = parseFloat(document.getElementById('bis-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('bis-iter').value) || 100;
      if (!expr) { alert('Ingresa la función f(x).'); return null; }
      if (isNaN(xl) || isNaN(xu)) { alert('Ingresa los límites xl y xu.'); return null; }
      return { expr, xl, xu, tol, maxIter, xMin: xl - 1, xMax: xu + 1 };
    },
    tableColumns: [
      { key: 'iter', label: 'n', cls: 'iter' },
      { key: 'xl',   label: 'Xl',   format: fmt6, cls: 'num' },
      { key: 'xu',   label: 'Xu',   format: fmt6, cls: 'num' },
      { key: 'xr',   label: 'Xr',   format: fmt6, cls: 'root num' },
      { key: 'fxl',  label: 'f(Xl)', format: fmt6, cls: 'num' },
      { key: 'fxr',  label: 'f(Xr)', format: fmt6, cls: 'num' },
      { key: 'ea',   label: 'Ea %', format: pct,  cls: 'err num' },
    ],
    chartFnId:  'bis-chart-fn',
    chartErrId: 'bis-chart-err',
    resultId:   'bis-result',
    tableId:    'bis-table',
    btnId:      'bis-btn',
    methodName: 'Bisección',
    chartColor: ChartUtils.COLORS.blue,
  });
}

// ── Falsa Posición page ───────────────────────────────────────
function initFalsaPosicion() {
  setupMethodPage({
    pageId: 'falsa-posicion',
    methodFn: p => MathEngine.falsaPosicion(p.expr, p.xl, p.xu, p.tol, p.maxIter),
    getParams: () => {
      const expr = document.getElementById('fp-expr').value.trim();
      const xl   = parseFloat(document.getElementById('fp-xl').value);
      const xu   = parseFloat(document.getElementById('fp-xu').value);
      const tol  = parseFloat(document.getElementById('fp-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('fp-iter').value) || 100;
      if (!expr || isNaN(xl) || isNaN(xu)) { alert('Completa todos los campos.'); return null; }
      return { expr, xl, xu, tol, maxIter, xMin: xl - 1, xMax: xu + 1 };
    },
    tableColumns: [
      { key: 'iter', label: 'n', cls: 'iter' },
      { key: 'xl',  label: 'Xl',    format: fmt6, cls: 'num' },
      { key: 'xu',  label: 'Xu',    format: fmt6, cls: 'num' },
      { key: 'xr',  label: 'Xr',    format: fmt6, cls: 'root num' },
      { key: 'fxl', label: 'f(Xl)', format: fmt6, cls: 'num' },
      { key: 'fxr', label: 'f(Xr)', format: fmt6, cls: 'num' },
      { key: 'ea',  label: 'Ea %',  format: pct,  cls: 'err num' },
    ],
    chartFnId: 'fp-chart-fn', chartErrId: 'fp-chart-err',
    resultId: 'fp-result', tableId: 'fp-table', btnId: 'fp-btn',
    methodName: 'Falsa Posición', chartColor: ChartUtils.COLORS.amber,
  });
}

// ── Newton-Raphson ────────────────────────────────────────────
function initNewton() {
  setupMethodPage({
    pageId: 'newton',
    methodFn: p => {
      const r1 = MathEngine.newtonRaphson(p.expr, p.x0, p.tol, p.maxIter);
      const r2 = MathEngine.newtonRaphsonModificado(p.expr, p.x0, p.tol, p.maxIter);
      // Display NR; NRM result shown separately
      window._nrmResult = r2;
      return r1;
    },
    getParams: () => {
      const expr = document.getElementById('nr-expr').value.trim();
      const x0   = parseFloat(document.getElementById('nr-x0').value);
      const tol  = parseFloat(document.getElementById('nr-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('nr-iter').value) || 100;
      if (!expr || isNaN(x0)) { alert('Completa todos los campos.'); return null; }
      return { expr, x0, tol, maxIter, xMin: x0 - 4, xMax: x0 + 4 };
    },
    tableColumns: [
      { key: 'iter',  label: 'n',      cls: 'iter' },
      { key: 'xi',    label: 'xᵢ',     format: fmt6, cls: 'num' },
      { key: 'fxi',   label: 'f(xᵢ)',  format: fmt6, cls: 'num' },
      { key: 'dfxi',  label: "f'(xᵢ)", format: fmt6, cls: 'num' },
      { key: 'xNew',  label: 'xᵢ₊₁',  format: fmt6, cls: 'root num' },
      { key: 'ea',    label: 'Ea %',   format: pct,  cls: 'err num' },
    ],
    chartFnId: 'nr-chart-fn', chartErrId: 'nr-chart-err',
    resultId: 'nr-result', tableId: 'nr-table', btnId: 'nr-btn',
    methodName: 'Newton-Raphson', chartColor: ChartUtils.COLORS.green,
  });

  // Also render NRM table after NR
  const origBtn = document.getElementById('nr-btn');
  if (origBtn) {
    origBtn.addEventListener('click', () => {
      setTimeout(() => {
        if (window._nrmResult && !window._nrmResult.error) {
          const nrmTableEl = document.getElementById('nrm-table');
          if (nrmTableEl) {
            nrmTableEl.innerHTML = buildTable(window._nrmResult.rows, [
              { key:'iter',  label:'n',       cls:'iter' },
              { key:'xi',    label:'xᵢ',      format:fmt6, cls:'num' },
              { key:'fxi',   label:'f(xᵢ)',   format:fmt6, cls:'num' },
              { key:'dfxi',  label:"f'(xᵢ)", format:fmt6, cls:'num' },
              { key:'d2fxi', label:"f''(xᵢ)",format:fmt6, cls:'num' },
              { key:'xNew',  label:'xᵢ₊₁',   format:fmt6, cls:'root num' },
              { key:'ea',    label:'Ea %',    format:pct,  cls:'err num' },
            ]);
          }
          const nrmResult = document.getElementById('nrm-result');
          if (nrmResult) {
            nrmResult.innerHTML = resultSummary(window._nrmResult, 'Newton-Raphson Modificado');
          }
          ChartUtils.plotError('nrm-chart-err', window._nrmResult.rows, 'NR Modificado', ChartUtils.COLORS.purple);
        }
      }, 100);
    }, { passive: true });
  }
}

// ── Secante ───────────────────────────────────────────────────
function initSecante() {
  setupMethodPage({
    pageId: 'secante',
    methodFn: p => MathEngine.secante(p.expr, p.x0, p.x1, p.tol, p.maxIter),
    getParams: () => {
      const expr = document.getElementById('sec-expr').value.trim();
      const x0   = parseFloat(document.getElementById('sec-x0').value);
      const x1   = parseFloat(document.getElementById('sec-x1').value);
      const tol  = parseFloat(document.getElementById('sec-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('sec-iter').value) || 100;
      if (!expr || isNaN(x0) || isNaN(x1)) { alert('Completa todos los campos.'); return null; }
      return { expr, x0, x1, tol, maxIter, xMin: Math.min(x0,x1) - 2, xMax: Math.max(x0,x1) + 2 };
    },
    tableColumns: [
      { key:'iter',  label:'n',       cls:'iter' },
      { key:'xi_1',  label:'xᵢ₋₁',   format:fmt6, cls:'num' },
      { key:'xi',    label:'xᵢ',      format:fmt6, cls:'num' },
      { key:'fxi_1', label:'f(xᵢ₋₁)', format:fmt6, cls:'num' },
      { key:'fxi',   label:'f(xᵢ)',   format:fmt6, cls:'num' },
      { key:'xNew',  label:'xᵢ₊₁',   format:fmt6, cls:'root num' },
      { key:'ea',    label:'Ea %',    format:pct,  cls:'err num' },
    ],
    chartFnId:'sec-chart-fn', chartErrId:'sec-chart-err',
    resultId:'sec-result', tableId:'sec-table', btnId:'sec-btn',
    methodName:'Secante', chartColor: ChartUtils.COLORS.purple,
  });
}

// ── Punto Fijo ────────────────────────────────────────────────
function initPuntoFijo() {
  setupMethodPage({
    pageId: 'punto-fijo',
    methodFn: p => MathEngine.puntoFijo(p.gExpr, p.x0, p.tol, p.maxIter),
    getParams: () => {
      const expr  = document.getElementById('pf-expr').value.trim();
      const gExpr = document.getElementById('pf-gexpr').value.trim();
      const x0    = parseFloat(document.getElementById('pf-x0').value);
      const tol   = parseFloat(document.getElementById('pf-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('pf-iter').value) || 100;
      if (!gExpr || isNaN(x0)) { alert('Ingresa g(x) y x₀.'); return null; }
      window._pfExpr = expr;
      return { expr, gExpr, x0, tol, maxIter, xMin: x0 - 4, xMax: x0 + 4 };
    },
    tableColumns: [
      { key:'iter', label:'n',     cls:'iter' },
      { key:'xi',   label:'xᵢ',   format:fmt6, cls:'num' },
      { key:'gxi',  label:'g(xᵢ)',format:fmt6, cls:'root num' },
      { key:'ea',   label:'Ea %', format:pct,  cls:'err num' },
    ],
    chartFnId:'pf-chart-fn', chartErrId:'pf-chart-err',
    resultId:'pf-result', tableId:'pf-table', btnId:'pf-btn',
    methodName:'Punto Fijo', chartColor: ChartUtils.COLORS.pink,
  });
}

// ── Müller ────────────────────────────────────────────────────
function initMuller() {
  setupMethodPage({
    pageId: 'muller',
    methodFn: p => MathEngine.muller(p.expr, p.x0, p.x1, p.x2, p.tol, p.maxIter),
    getParams: () => {
      const expr = document.getElementById('mul-expr').value.trim();
      const x0   = parseFloat(document.getElementById('mul-x0').value);
      const x1   = parseFloat(document.getElementById('mul-x1').value);
      const x2   = parseFloat(document.getElementById('mul-x2').value);
      const tol  = parseFloat(document.getElementById('mul-tol').value) || 0.0001;
      const maxIter = parseInt(document.getElementById('mul-iter').value) || 100;
      if (!expr || isNaN(x0) || isNaN(x1) || isNaN(x2)) { alert('Completa todos los campos.'); return null; }
      const mn = Math.min(x0,x1,x2), mx = Math.max(x0,x1,x2);
      return { expr, x0, x1, x2, tol, maxIter, xMin: mn - 2, xMax: mx + 2 };
    },
    tableColumns: [
      { key:'iter', label:'n',    cls:'iter' },
      { key:'p2',   label:'x₂',  format:fmt6, cls:'num' },
      { key:'a',    label:'a',   format:fmt6, cls:'num' },
      { key:'b',    label:'b',   format:fmt6, cls:'num' },
      { key:'c',    label:'c',   format:fmt6, cls:'num' },
      { key:'xNew', label:'xᴿ',  format:fmt6, cls:'root num' },
      { key:'ea',   label:'Ea %',format:pct,  cls:'err num' },
    ],
    chartFnId:'mul-chart-fn', chartErrId:'mul-chart-err',
    resultId:'mul-result', tableId:'mul-table', btnId:'mul-btn',
    methodName:'Müller', chartColor: ChartUtils.COLORS.red,
  });
}

// ── Comparación ───────────────────────────────────────────────
function initComparacion() {
  const btn = document.getElementById('cmp-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const expr = document.getElementById('cmp-expr').value.trim();
    const xl   = parseFloat(document.getElementById('cmp-xl').value);
    const xu   = parseFloat(document.getElementById('cmp-xu').value);
    const x0   = parseFloat(document.getElementById('cmp-x0').value);
    const x1   = parseFloat(document.getElementById('cmp-x1').value);
    const x2   = parseFloat(document.getElementById('cmp-x2').value);
    const gExp = document.getElementById('cmp-gexpr').value.trim();
    const tol  = parseFloat(document.getElementById('cmp-tol').value) || 0.0001;
    const maxIter = parseInt(document.getElementById('cmp-iter').value) || 50;

    if (!expr) { alert('Ingresa f(x).'); return; }

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Ejecutando todos los métodos…';

    setTimeout(() => {
      const results = MathEngine.runAll(expr, { xl, xu, x0, x1, x2, gExpr: gExp, tol, maxIter });

      // Summary table
      const methodNames = {
        biseccion:'Bisección', falsaPosicion:'Falsa Posición',
        newton:'Newton-Raphson', newtonMod:'NR Modificado',
        secante:'Secante', puntoFijo:'Punto Fijo', muller:'Müller'
      };
      let summaryRows = '';
      for (const [k, r] of Object.entries(results)) {
        const name = methodNames[k] || k;
        if (r.error) {
          summaryRows += `<tr><td>${name}</td><td colspan="4" style="color:var(--accent4)">⚠ ${r.error}</td></tr>`;
        } else {
          summaryRows += `<tr>
            <td>${name}</td>
            <td class="num root">${r.root != null ? r.root.toFixed(8) : '—'}</td>
            <td class="num">${MathEngine.eval(expr, r.root).toFixed(8)}</td>
            <td class="num err">${r.finalError < 200 ? r.finalError.toFixed(6)+'%' : '—'}</td>
            <td class="num iter">${r.iterations}</td>
          </tr>`;
        }
      }

      document.getElementById('cmp-summary').innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>
              <th>Método</th><th>Raíz</th><th>f(raíz)</th><th>Error Final</th><th>Iteraciones</th>
            </tr></thead>
            <tbody>${summaryRows}</tbody>
          </table>
        </div>`;

      // Charts
      const xMin = isNaN(xl) ? x0 - 4 : xl - 1;
      const xMax = isNaN(xu) ? x0 + 4 : xu + 1;
      ChartUtils.plotFunctionMultiRoot('cmp-chart-fn', expr, xMin, xMax, results);
      ChartUtils.plotComparison('cmp-chart-err', results);

      btn.disabled = false;
      btn.textContent = 'Comparar Métodos';
    }, 40);
  });
}

// ── Acerca de ─────────────────────────────────────────────────
function initAcercaDe() { /* static, nothing to init */ }

// ── DOMContentLoaded ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Nav.init();

  initBiseccion();
  initFalsaPosicion();
  initNewton();
  initSecante();
  initPuntoFijo();
  initMuller();
  initComparacion();
  initAcercaDe();

  // Default page
  Nav.go('home');
});
