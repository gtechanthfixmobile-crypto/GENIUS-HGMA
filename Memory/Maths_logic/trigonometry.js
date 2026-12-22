/**
 * trigonometry.js
 * Angle conversions, trig/inverse trig functions & periodic helpers.
 */

function assertNumber(val, name = "value") {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error(`Invalid ${name}: expected a finite number.`);
  }
}

export function degToRad(degrees) {
  assertNumber(degrees, "degrees");
  return (degrees * Math.PI) / 180;
}

export function radToDeg(radians) {
  assertNumber(radians, "radians");
  return (radians * 180) / Math.PI;
}

export function normalizeAngleDeg(degrees) {
  assertNumber(degrees, "degrees");
  return ((degrees % 360) + 360) % 360;
}

export function normalizeAngleRad(radians) {
  assertNumber(radians, "radians");
  const twoPi = 2 * Math.PI;
  return ((radians % twoPi) + twoPi) % twoPi;
}

export function sin(value, inDegrees = false) {
  assertNumber(value);
  return Math.sin(inDegrees ? degToRad(value) : value);
}

export function cos(value, inDegrees = false) {
  assertNumber(value);
  return Math.cos(inDegrees ? degToRad(value) : value);
}

export function tan(value, inDegrees = false) {
  assertNumber(value);
  const rad = inDegrees ? degToRad(value) : value;
  const c = Math.cos(rad);
  if (Math.abs(c) < 1e-12) {
    throw new Error("Tangent is undefined at odd multiples of 90 degrees (pi/2).");
  }
  return Math.sin(rad) / c;
}

export function asin(ratio, returnDegrees = false) {
  assertNumber(ratio, "ratio");
  if (ratio < -1 || ratio > 1) {
    throw new Error("asin domain error: input must be between -1 and 1.");
  }
  const rad = Math.asin(ratio);
  return returnDegrees ? radToDeg(rad) : rad;
}

export function acos(ratio, returnDegrees = false) {
  assertNumber(ratio, "ratio");
  if (ratio < -1 || ratio > 1) {
    throw new Error("acos domain error: input must be between -1 and 1.");
  }
  const rad = Math.acos(ratio);
  return returnDegrees ? radToDeg(rad) : rad;
}

export function atan(value, returnDegrees = false) {
  assertNumber(value);
  const rad = Math.atan(value);
  return returnDegrees ? radToDeg(rad) : rad;
}

export function solveRightTriangle(a, b) {
  assertNumber(a, "side a");
  assertNumber(b, "side b");
  if (a <= 0 || b <= 0) {
    throw new Error("Triangle sides must be positive numbers.");
  }
  const hypotenuse = Math.hypot(a, b);
  return {
    a,
    b,
    hypotenuse,
    angleADeg: radToDeg(Math.atan2(a, b)),
    angleBDeg: radToDeg(Math.atan2(b, a))
  };
}
