/**
 * algebra.js
 * Equation solving, polynomials, and number-theory utilities.
 */

function assertNumber(val, name = "value") {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error(`Invalid ${name}: expected a finite number.`);
  }
}

export function solveLinear(a, b) {
  assertNumber(a, "a");
  assertNumber(b, "b");
  if (a === 0) {
    if (b === 0) return { type: "infinite_solutions", roots: [] };
    return { type: "no_solution", roots: [] };
  }
  return { type: "unique", roots: [-b / a] };
}

export function solveQuadratic(a, b, c) {
  assertNumber(a, "a");
  assertNumber(b, "b");
  assertNumber(c, "c");
  if (a === 0) return solveLinear(b, c);

  const discriminant = b * b - 4 * a * c;
  if (discriminant > 0) {
    const sqrtD = Math.sqrt(discriminant);
    return {
      type: "two_real",
      discriminant,
      roots: [(-b + sqrtD) / (2 * a), (-b - sqrtD) / (2 * a)]
    };
  }
  if (discriminant === 0) {
    return {
      type: "one_real",
      discriminant,
      roots: [-b / (2 * a)]
    };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(-discriminant) / (2 * a);
  return {
    type: "complex",
    discriminant,
    roots: [
      { real: realPart, imag: imagPart },
      { real: realPart, imag: -imagPart }
    ]
  };
}

/**
 * Evaluates polynomial coefficients [a0, a1, a2, ...] at x:
 * a0 + a1*x + a2*x^2 + ...
 */
export function evaluatePolynomial(coefficients, x) {
  if (!Array.isArray(coefficients) || coefficients.length === 0) {
    throw new Error("Coefficients must be a non-empty array.");
  }
  assertNumber(x, "x");
  return coefficients.reduce((acc, coeff, power) => acc + coeff * Math.pow(x, power), 0);
}

export function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

export function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b);
}

export function isPrime(n) {
  const num = Math.trunc(n);
  if (num < 2) return false;
  if (num === 2) return true;
  if (num % 2 === 0) return false;
  const limit = Math.sqrt(num);
  for (let i = 3; i <= limit; i += 2) {
    if (num % i === 0) return false;
  }
  return true;
}

export function factorial(n) {
  const num = Math.trunc(n);
  if (num < 0) throw new Error("Factorial is undefined for negative numbers.");
  if (num > 170) throw new Error("Factorial overflow: input must be <= 170.");
  let res = 1;
  for (let i = 2; i <= num; i++) res *= i;
  return res;
}
