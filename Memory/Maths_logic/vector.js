/**
 * vector.js
 * Core vector operations for GENIUS HGMA Math Engine.
 */

function assertVector(v, name = "vector") {
  if (!Array.isArray(v) || v.length === 0 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) {
    throw new Error(`Invalid ${name}: expected a non-empty array of finite numbers.`);
  }
}

function assertSameLength(a, b) {
  assertVector(a, "vector A");
  assertVector(b, "vector B");
  if (a.length !== b.length) {
    throw new Error(`Vector dimension mismatch: ${a.length} !== ${b.length}.`);
  }
}

export function addVectors(a, b) {
  assertSameLength(a, b);
  return a.map((val, i) => val + b[i]);
}

export function subtractVectors(a, b) {
  assertSameLength(a, b);
  return a.map((val, i) => val - b[i]);
}

export function scaleVector(v, scalar) {
  assertVector(v);
  if (typeof scalar !== "number" || !Number.isFinite(scalar)) {
    throw new Error("Invalid scalar: expected a finite number.");
  }
  return v.map((val) => val * scalar);
}

export function dotProduct(a, b) {
  assertSameLength(a, b);
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}

export function crossProduct(a, b) {
  assertSameLength(a, b);
  if (a.length !== 3) {
    throw new Error("Cross product is only defined for 3D vectors.");
  }
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

export function magnitude(v) {
  assertVector(v);
  return Math.sqrt(v.reduce((sum, val) => sum + val * val, 0));
}

export function normalize(v) {
  const mag = magnitude(v);
  if (mag === 0) {
    throw new Error("Cannot normalize a zero vector.");
  }
  return v.map((val) => val / mag);
}

export function distance(a, b) {
  assertSameLength(a, b);
  return magnitude(subtractVectors(a, b));
}

export function angleBetween(a, b) {
  const magA = magnitude(a);
  const magB = magnitude(b);
  if (magA === 0 || magB === 0) {
    throw new Error("Cannot compute angle with a zero vector.");
  }
  const cosTheta = Math.max(-1, Math.min(1, dotProduct(a, b) / (magA * magB)));
  return Math.acos(cosTheta);
}

export function projectVector(a, ontoB) {
  const denom = dotProduct(ontoB, ontoB);
  if (denom === 0) {
    throw new Error("Cannot project onto a zero vector.");
  }
  const scalar = dotProduct(a, ontoB) / denom;
  return scaleVector(ontoB, scalar);
}
