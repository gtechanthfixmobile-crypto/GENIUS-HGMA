/**
 * matrix.js
 * 2D matrix & linear algebra operations for GENIUS HGMA Math Engine.
 */

function assertMatrix(m, name = "matrix") {
  if (
    !Array.isArray(m) ||
    m.length === 0 ||
    !Array.isArray(m[0]) ||
    m[0].length === 0
  ) {
    throw new Error(`Invalid ${name}: expected a non-empty 2D array.`);
  }
  const cols = m[0].length;
  for (let r = 0; r < m.length; r++) {
    if (!Array.isArray(m[r]) || m[r].length !== cols) {
      throw new Error(`Invalid ${name}: all rows must have equal length.`);
    }
    if (!m[r].every((v) => typeof v === "number" && Number.isFinite(v))) {
      throw new Error(`Invalid ${name}: all entries must be finite numbers.`);
    }
  }
}

export function dimensions(m) {
  assertMatrix(m);
  return { rows: m.length, cols: m[0].length };
}

export function identityMatrix(size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new Error("Identity matrix size must be a positive integer.");
  }
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => (r === c ? 1 : 0))
  );
}

export function addMatrices(a, b) {
  assertMatrix(a, "matrix A");
  assertMatrix(b, "matrix B");
  if (a.length !== b.length || a[0].length !== b[0].length) {
    throw new Error("Matrix dimension mismatch for addition.");
  }
  return a.map((row, r) => row.map((val, c) => val + b[r][c]));
}

export function subtractMatrices(a, b) {
  assertMatrix(a, "matrix A");
  assertMatrix(b, "matrix B");
  if (a.length !== b.length || a[0].length !== b[0].length) {
    throw new Error("Matrix dimension mismatch for subtraction.");
  }
  return a.map((row, r) => row.map((val, c) => val - b[r][c]));
}

export function scaleMatrix(m, scalar) {
  assertMatrix(m);
  if (typeof scalar !== "number" || !Number.isFinite(scalar)) {
    throw new Error("Invalid scalar: expected a finite number.");
  }
  return m.map((row) => row.map((val) => val * scalar));
}

export function transpose(m) {
  assertMatrix(m);
  const rows = m.length;
  const cols = m[0].length;
  return Array.from({ length: cols }, (_, c) =>
    Array.from({ length: rows }, (_, r) => m[r][c])
  );
}

export function multiplyMatrices(a, b) {
  assertMatrix(a, "matrix A");
  assertMatrix(b, "matrix B");
  if (a[0].length !== b.length) {
    throw new Error(
      `Cannot multiply ${a.length}x${a[0].length} matrix by ${b.length}x${b[0].length} matrix.`
    );
  }
  const result = Array.from({ length: a.length }, () => Array(b[0].length).fill(0));
  for (let r = 0; r < a.length; r++) {
    for (let c = 0; c < b[0].length; c++) {
      let sum = 0;
      for (let k = 0; k < a[0].length; k++) {
        sum += a[r][k] * b[k][c];
      }
      result[r][c] = sum;
    }
  }
  return result;
}

export function determinant(m) {
  assertMatrix(m);
  const n = m.length;
  if (n !== m[0].length) {
    throw new Error("Determinant is only defined for square matrices.");
  }
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];

  let det = 0;
  for (let c = 0; c < n; c++) {
    const minor = m.slice(1).map((row) => row.filter((_, colIdx) => colIdx !== c));
    det += (c % 2 === 0 ? 1 : -1) * m[0][c] * determinant(minor);
  }
  return det;
}

export function inverse(m) {
  assertMatrix(m);
  const n = m.length;
  if (n !== m[0].length) {
    throw new Error("Inverse is only defined for square matrices.");
  }

  const aug = m.map((row, r) => [...row, ...identityMatrix(n)[r]]);

  for (let i = 0; i < n; i++) {
    let pivotRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[pivotRow][i])) {
        pivotRow = r;
      }
    }
    if (Math.abs(aug[pivotRow][i]) < 1e-12) {
      throw new Error("Matrix is singular and cannot be inverted.");
    }
    [aug[i], aug[pivotRow]] = [aug[pivotRow], aug[i]];

    const pivot = aug[i][i];
    for (let c = 0; c < 2 * n; c++) {
      aug[i][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = aug[r][i];
      for (let c = 0; c < 2 * n; c++) {
        aug[r][c] -= factor * aug[i][c];
      }
    }
  }

  return aug.map((row) => row.slice(n));
}
