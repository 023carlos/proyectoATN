/* =========================================
   js/math-engine.js
   Motor de cálculo numérico:
   - Parser de funciones
   - Bisección, Falsa Posición, Newton-Raphson,
     Newton-Raphson Modificado, Secante, Punto Fijo, Müller
   ========================================= */

"use strict";

// ── Function evaluator ──────────────────────────────────────────
// Safely evaluates a math expression string at a given x value.
function parseAndEval(expr, x) {

  let e = expr
    .replace(/\^/g, '**')
    .replace(/(\d)(x)/g, '$1*x')

    .replace(/\bsen\(/gi, 'Math.sin(')
    .replace(/\bsin\(/gi, 'Math.sin(')
    .replace(/\bcos\(/gi, 'Math.cos(')
    .replace(/\btan\(/gi, 'Math.tan(')
    .replace(/\basin\(/gi, 'Math.asin(')
    .replace(/\bacos\(/gi, 'Math.acos(')
    .replace(/\batan\(/gi, 'Math.atan(')
    .replace(/\bexp\(/gi, 'Math.exp(')
    .replace(/\bln\(/gi, 'Math.log(')
    .replace(/\blog10\(/gi, 'Math.log10(')
    .replace(/\blog\(/gi, 'Math.log(')
    .replace(/\bsqrt\(/gi, 'Math.sqrt(')
    .replace(/\babs\(/gi, 'Math.abs(')

    .replace(/\bpi\b/gi, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');

  try {
    const fn = new Function(
      'x',
      `"use strict"; return (${e});`
    );

    const val = fn(x);

    if (!isFinite(val)) return NaN;

    return val;

  } catch {
    return NaN;
  }
}

// Numerical derivative using central difference
function numericalDerivative(expr, x, h = 1e-7) {
  return (parseAndEval(expr, x + h) - parseAndEval(expr, x - h)) / (2 * h);
}

// Second derivative
function numericalDerivative2(expr, x, h = 1e-5) {
  return (parseAndEval(expr, x + h) - 2*parseAndEval(expr, x) + parseAndEval(expr, x - h)) / (h * h);
}

// Relative approximate error %
function relError(xNew, xOld) {
  if (xNew === 0) return Infinity;
  return Math.abs((xNew - xOld) / xNew) * 100;
}

// ── BISECCIÓN ──────────────────────────────────────────────────
function biseccion(expr, xl, xu, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let xrOld = xl;

  if (parseAndEval(expr, xl) * parseAndEval(expr, xu) >= 0) {
    return { error: 'f(xl) y f(xu) deben tener signos opuestos. Verifique el intervalo.' };
  }

  for (let i = 1; i <= maxIter; i++) {
    const fxl = parseAndEval(expr, xl);
    const fxu = parseAndEval(expr, xu);
    const xr  = (xl + xu) / 2;
    const fxr = parseAndEval(expr, xr);
    const ea  = i === 1 ? 100 : relError(xr, xrOld);

    rows.push({ iter: i, xl, xu, xr, fxl, fxr, ea });

    if (ea < tol && i > 1) break;
    if (isNaN(fxr)) { return { error: 'La función devuelve NaN. Revisa la expresión.' }; }

    if (fxl * fxr < 0) xu = xr;
    else xl = xr;

    xrOld = xr;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xr, finalError: last.ea, iterations: rows.length };
}

// ── FALSA POSICIÓN ────────────────────────────────────────────
function falsaPosicion(expr, xl, xu, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let xrOld = xl;

  if (parseAndEval(expr, xl) * parseAndEval(expr, xu) >= 0) {
    return { error: 'f(xl) y f(xu) deben tener signos opuestos.' };
  }

  for (let i = 1; i <= maxIter; i++) {
    const fxl = parseAndEval(expr, xl);
    const fxu = parseAndEval(expr, xu);
    const xr  = xu - fxu * (xl - xu) / (fxl - fxu);
    const fxr = parseAndEval(expr, xr);
    const ea  = i === 1 ? 100 : relError(xr, xrOld);

    rows.push({ iter: i, xl, xu, xr, fxl, fxr, ea });

    if (ea < tol && i > 1) break;

    if (fxl * fxr < 0) xu = xr;
    else xl = xr;

    xrOld = xr;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xr, finalError: last.ea, iterations: rows.length };
}

// ── NEWTON-RAPHSON ────────────────────────────────────────────
function newtonRaphson(expr, x0, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let xi = x0;

  for (let i = 1; i <= maxIter; i++) {
    const fxi  = parseAndEval(expr, xi);
    const dfxi = numericalDerivative(expr, xi);

    if (Math.abs(dfxi) < 1e-14) {
      return { error: 'Derivada igual a cero. El método no puede continuar.' };
    }

    const xNew = xi - fxi / dfxi;
    const ea   = i === 1 ? 100 : relError(xNew, xi);

    rows.push({ iter: i, xi, fxi, dfxi, xNew, ea });

    if (ea < tol && i > 1) break;
    xi = xNew;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xNew, finalError: last.ea, iterations: rows.length };
}

// ── NEWTON-RAPHSON MODIFICADO ─────────────────────────────────
function newtonRaphsonModificado(expr, x0, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let xi = x0;

  for (let i = 1; i <= maxIter; i++) {
    const fxi   = parseAndEval(expr, xi);
    const dfxi  = numericalDerivative(expr, xi);
    const d2fxi = numericalDerivative2(expr, xi);

    const denom = dfxi * dfxi - fxi * d2fxi;
    if (Math.abs(denom) < 1e-14) {
      return { error: 'Denominador igual a cero en NRM.' };
    }

    const xNew = xi - (fxi * dfxi) / denom;
    const ea   = i === 1 ? 100 : relError(xNew, xi);

    rows.push({ iter: i, xi, fxi, dfxi, d2fxi, xNew, ea });

    if (ea < tol && i > 1) break;
    xi = xNew;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xNew, finalError: last.ea, iterations: rows.length };
}

// ── SECANTE ───────────────────────────────────────────────────
function secante(expr, x0, x1, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let xi_1 = x0, xi = x1;

  for (let i = 1; i <= maxIter; i++) {
    const fxi_1 = parseAndEval(expr, xi_1);
    const fxi   = parseAndEval(expr, xi);
    const denom = fxi_1 - fxi;

    if (Math.abs(denom) < 1e-14) {
      return { error: 'División por cero en método de la Secante.' };
    }

    const xNew = xi - fxi * (xi_1 - xi) / denom;
    const ea   = i === 1 ? 100 : relError(xNew, xi);

    rows.push({ iter: i, xi_1, xi, fxi_1, fxi, xNew, ea });

    if (ea < tol && i > 1) break;
    xi_1 = xi;
    xi   = xNew;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xNew, finalError: last.ea, iterations: rows.length };
}

// ── PUNTO FIJO ────────────────────────────────────────────────
function puntoFijo(exprG, x0, tol = 0.0001, maxIter = 100) {
  // exprG is g(x) where x = g(x)
  const rows = [];
  let xi = x0;

  for (let i = 1; i <= maxIter; i++) {
    const gxi  = parseAndEval(exprG, xi);
    const ea   = i === 1 ? 100 : relError(gxi, xi);

    rows.push({ iter: i, xi, gxi, ea });

    if (isNaN(gxi)) return { error: 'g(x) devuelve NaN. Revisa la expresión g(x).' };
    if (ea < tol && i > 1) break;
    xi = gxi;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.gxi, finalError: last.ea, iterations: rows.length };
}

// ── MÜLLER ────────────────────────────────────────────────────
function muller(expr, x0, x1, x2, tol = 0.0001, maxIter = 100) {
  const rows = [];
  let p0 = x0, p1 = x1, p2 = x2;

  for (let i = 1; i <= maxIter; i++) {
    const fp0 = parseAndEval(expr, p0);
    const fp1 = parseAndEval(expr, p1);
    const fp2 = parseAndEval(expr, p2);

    const h0 = p1 - p0, h1 = p2 - p1;
    const d0 = (fp1 - fp0) / h0;
    const d1 = (fp2 - fp1) / h1;
    const a  = (d1 - d0) / (h1 + h0);
    const b  = a * h1 + d1;
    const c  = fp2;

    const discriminant = b * b - 4 * a * c;
    // For real roots
    const sqrtDisc = discriminant >= 0
      ? Math.sqrt(discriminant)
      : Math.sqrt(Math.abs(discriminant));

    const denom = Math.abs(b + sqrtDisc) > Math.abs(b - sqrtDisc)
      ? b + sqrtDisc
      : b - sqrtDisc;

    if (Math.abs(denom) < 1e-14) return { error: 'Denominador cero en Müller.' };

    const xNew = p2 - (2 * c) / denom;
    const ea   = i === 1 ? 100 : relError(xNew, p2);
    const isComplex = discriminant < 0;

    rows.push({ iter: i, p0, p1, p2, a, b, c, xNew, ea, isComplex });

    if (ea < tol && i > 1) break;
    p0 = p1; p1 = p2; p2 = xNew;
  }

  const last = rows[rows.length - 1];
  return { rows, root: last.xNew, finalError: last.ea, iterations: rows.length };
}

// ── Comparison runner ─────────────────────────────────────────
function runAll(expr, params) {
  // params: { xl, xu, x0, x1, x2, gExpr, tol, maxIter }
  const { xl = 0, xu = 2, x0 = 1, x1 = 2, x2 = 1.5, gExpr = '', tol = 0.0001, maxIter = 50 } = params;
  return {
    biseccion:    biseccion(expr, xl, xu, tol, maxIter),
    falsaPosicion: falsaPosicion(expr, xl, xu, tol, maxIter),
    newton:        newtonRaphson(expr, x0, tol, maxIter),
    newtonMod:     newtonRaphsonModificado(expr, x0, tol, maxIter),
    secante:       secante(expr, x0, x1, tol, maxIter),
    puntoFijo:     gExpr ? puntoFijo(gExpr, x0, tol, maxIter) : { error: 'Ingresa g(x) para Punto Fijo.' },
    muller:        muller(expr, x0, x1, x2, tol, maxIter),
  };
}

// ── Sample points for chart ───────────────────────────────────
function sampleFunction(expr, xMin, xMax, n = 400) {
  const xs = [], ys = [];
  const step = (xMax - xMin) / n;
  for (let i = 0; i <= n; i++) {
    const x = xMin + i * step;
    const y = parseAndEval(expr, x);
    xs.push(x);
    ys.push(Math.abs(y) > 1e6 ? null : y);   // clip large values
  }
  return { xs, ys };
}

// Export
window.MathEngine = {
  eval: parseAndEval,
  derivative: numericalDerivative,
  biseccion,
  falsaPosicion,
  newtonRaphson,
  newtonRaphsonModificado,
  secante,
  puntoFijo,
  muller,
  runAll,
  sampleFunction,
  relError,
};
