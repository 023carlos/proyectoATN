/* =========================================
   js/charts.js
   Utilidades de graficación con Chart.js
   ========================================= */

"use strict";

const ChartUtils = (() => {
  // Color palette
  const COLORS = {
    blue:   '#63b3ed',
    amber:  '#f6ad55',
    green:  '#68d391',
    red:    '#fc8181',
    purple: '#b794f4',
    pink:   '#f687b3',
    teal:   '#4fd1c5',
    white:  '#e2e8f0',
  };

  const PALETTE = Object.values(COLORS);

  // Chart.js global defaults
  if (window.Chart) {
    Chart.defaults.color = '#718096';
    Chart.defaults.borderColor = 'rgba(99,179,237,0.1)';
    Chart.defaults.font.family = "'Space Mono', monospace";
    Chart.defaults.font.size = 11;
  }

  function destroy(id) {
    const existing = Chart.getChart(id);
    if (existing) existing.destroy();
  }

  // ── Function plot ──────────────────────────────────────────
  function plotFunction(canvasId, expr, xMin, xMax, roots = [], label = 'f(x)') {
    destroy(canvasId);
    const { xs, ys } = MathEngine.sampleFunction(expr, xMin, xMax, 500);

    const rootDatasets = roots.map((r, i) => ({
      label: `Raíz ≈ ${r.toFixed(6)}`,
      data: [{ x: r, y: 0 }],
      type: 'scatter',
      backgroundColor: PALETTE[(i + 2) % PALETTE.length],
      borderColor:     PALETTE[(i + 2) % PALETTE.length],
      pointRadius: 7,
      pointHoverRadius: 9,
      showLine: false,
    }));

    return new Chart(canvasId, {
      type: 'line',
      data: {
        labels: xs,
        datasets: [
          {
            label,
            data: ys,
            borderColor: COLORS.blue,
            backgroundColor: 'rgba(99,179,237,0.06)',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            fill: true,
            spanGaps: false,
          },
          // Zero line
          {
            label: 'y = 0',
            data: xs.map(() => 0),
            borderColor: 'rgba(255,255,255,0.15)',
            borderDash: [4, 4],
            borderWidth: 1,
            pointRadius: 0,
            fill: false,
          },
          ...rootDatasets,
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 16 } },
          tooltip: {
            callbacks: {
              title: ctx => `x = ${parseFloat(ctx[0].label).toFixed(4)}`,
              label: ctx => `${ctx.dataset.label}: ${ctx.raw?.toFixed ? ctx.raw.toFixed(6) : ctx.raw}`,
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            title: { display: true, text: 'x', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
            ticks: {
              maxTicksLimit: 10,
              callback: v => parseFloat(v).toFixed(2),
            },
          },
          y: {
            title: { display: true, text: 'f(x)', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
          },
        },
      },
    });
  }

  // ── Error vs Iteration ────────────────────────────────────
  function plotError(canvasId, rows, label = 'Error %', color = COLORS.amber) {
    destroy(canvasId);
    const iters = rows.map(r => r.iter);
    const errs  = rows.map(r => Math.min(r.ea, 200));  // cap for display

    return new Chart(canvasId, {
      type: 'line',
      data: {
        labels: iters,
        datasets: [{
          label: label + ' Ea%',
          data: errs,
          borderColor: color,
          backgroundColor: color.replace(')', ',0.1)').replace('rgb', 'rgba'),
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.15,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 16 } },
          tooltip: {
            callbacks: {
              label: ctx => `Ea = ${ctx.raw.toFixed(6)}%`,
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Iteración', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
          },
          y: {
            type: 'logarithmic',
            title: { display: true, text: 'Error Relativo % (log)', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
          },
        },
      },
    });
  }

  // ── Multi-method error comparison ─────────────────────────
  function plotComparison(canvasId, results) {
    destroy(canvasId);

    const methodNames = {
      biseccion:     'Bisección',
      falsaPosicion: 'Falsa Posición',
      newton:        'Newton-Raphson',
      newtonMod:     'NR Modificado',
      secante:       'Secante',
      puntoFijo:     'Punto Fijo',
      muller:        'Müller',
    };

    const datasets = [];
    let colorIdx = 0;

    for (const [key, result] of Object.entries(results)) {
      if (result.error || !result.rows) { colorIdx++; continue; }
      const data = result.rows.map(r => ({ x: r.iter, y: Math.max(r.ea, 1e-10) }));
      datasets.push({
        label: methodNames[key] || key,
        data,
        borderColor: PALETTE[colorIdx % PALETTE.length],
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.1,
        showLine: true,
      });
      colorIdx++;
    }

    return new Chart(canvasId, {
      type: 'scatter',
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'nearest', intersect: false },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.dataset.label} — Iter ${ctx.raw.x}: Ea=${ctx.raw.y.toFixed(6)}%`,
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            title: { display: true, text: 'Iteración', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
            ticks: { stepSize: 1 },
          },
          y: {
            type: 'logarithmic',
            title: { display: true, text: 'Error Relativo % (log)', color: '#718096' },
            grid: { color: 'rgba(99,179,237,0.06)' },
          },
        },
      },
    });
  }

  // ── Convergence function plot (multi method roots) ────────
  function plotFunctionMultiRoot(canvasId, expr, xMin, xMax, resultsObj) {
    destroy(canvasId);
    const { xs, ys } = MathEngine.sampleFunction(expr, xMin, xMax, 500);
    const methodNames = {
      biseccion:'Bisección', falsaPosicion:'Falsa Posición',
      newton:'Newton-Raphson', newtonMod:'NR Modificado',
      secante:'Secante', puntoFijo:'Punto Fijo', muller:'Müller',
    };

    const rootDatasets = [];
    let ci = 0;
    for (const [key, res] of Object.entries(resultsObj)) {
      if (!res.error && res.root != null && isFinite(res.root)) {
        rootDatasets.push({
          label: (methodNames[key] || key) + ` → ${res.root.toFixed(5)}`,
          data: [{ x: res.root, y: 0 }],
          type: 'scatter',
          backgroundColor: PALETTE[(ci + 2) % PALETTE.length],
          borderColor:     PALETTE[(ci + 2) % PALETTE.length],
          pointRadius: 8, pointHoverRadius: 10,
          showLine: false,
        });
        ci++;
      }
    }

    return new Chart(canvasId, {
      type: 'line',
      data: {
        labels: xs,
        datasets: [
          {
            label: 'f(x)',
            data: ys,
            borderColor: COLORS.blue,
            backgroundColor: 'rgba(99,179,237,0.05)',
            borderWidth: 2, pointRadius: 0, tension: 0.2, fill: true, spanGaps: false,
          },
          { label: 'y=0', data: xs.map(() => 0), borderColor: 'rgba(255,255,255,0.12)',
            borderDash:[4,4], borderWidth:1, pointRadius:0, fill:false },
          ...rootDatasets,
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } } },
        scales: {
          x: { type:'linear', title:{display:true,text:'x',color:'#718096'}, grid:{color:'rgba(99,179,237,0.06)'}, ticks:{maxTicksLimit:10,callback:v=>parseFloat(v).toFixed(2)} },
          y: { title:{display:true,text:'f(x)',color:'#718096'}, grid:{color:'rgba(99,179,237,0.06)'} },
        },
      },
    });
  }

  return { plotFunction, plotError, plotComparison, plotFunctionMultiRoot, destroy, COLORS, PALETTE };
})();

window.ChartUtils = ChartUtils;
