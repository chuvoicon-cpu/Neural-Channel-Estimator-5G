/** Pure scientific & numerical helpers (Single Source of Truth for frontend math checks). */

export interface ComplexNum {
  re: number;
  im: number;
}

export function complexAdd(a: ComplexNum, b: ComplexNum): ComplexNum {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function complexMul(a: ComplexNum, b: ComplexNum): ComplexNum {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function complexDiv(a: ComplexNum, b: ComplexNum): ComplexNum {
  const denom = b.re * b.re + b.im * b.im;
  if (denom < 1e-12) return { re: 0, im: 0 };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

export function complexMag(a: ComplexNum): number {
  return Math.hypot(a.re, a.im);
}

export function complexPhaseDeg(a: ComplexNum): number {
  return (Math.atan2(a.im, a.re) * 180) / Math.PI;
}

export function dbToLinear(db: number): number {
  return 10 ** (db / 10);
}

export function linearToDb(lin: number): number {
  if (lin <= 0) return -Infinity;
  return 10 * Math.log10(lin);
}

export function ebnoToNo(ebnoDb: number, bitsPerSymbol = 2, codeRate = 0.5): number {
  return 1 / (dbToLinear(ebnoDb) * bitsPerSymbol * codeRate);
}

/** Exact parameter count formula matching src/models.py */
export function cnnParamCount(hidden = 32, numBlocks = 3): number {
  const conv1 = (2 * hidden * 9) + hidden;
  const hiddenBlocks = numBlocks * (hidden * hidden * 9 + hidden);
  const convOut = (hidden * 2 * 9) + 2;
  return conv1 + hiddenBlocks + convOut;
}

/** Exact parameter count matching TransformerChannelEstimator(d_model=32, nhead=4, num_layers=2) */
export function transformerParamCount(dModel = 32, numLayers = 2): number {
  const inProj = 2 * dModel + dModel;
  const ffn = 4 * dModel;
  // PyTorch TransformerEncoderLayer weights:
  // in_proj (3*d*d + 3*d) + out_proj (d*d + d) + linear1 (d*ffn + ffn) + linear2 (ffn*d + d) + 2*LayerNorm (4*d)
  const perLayer = (3 * dModel * dModel + 3 * dModel) + (dModel * dModel + dModel) + (dModel * ffn + ffn) + (ffn * dModel + dModel) + (4 * dModel);
  const outProj = dModel * 2 + 2;
  return inProj + numLayers * perLayer + outProj;
}

/**
 * Parses both international and Vietnamese numeric formats:
 * - "0,65" -> 0.65 (comma decimal)
 * Grouping is handled separately for exact integer answers.
 * - "1,1038" -> 1.1038
 */
export function parseVnNumber(raw: string): number {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return Number.NaN;
  const normalized = trimmed.replace(/,/g, ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function validateNumericAnswer(
  raw: string,
  expected: number,
  options: { exactInteger?: boolean; tol?: number }
): { valid: boolean; correct: boolean; parsed: number } {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return { valid: false, correct: false, parsed: Number.NaN };
  if (options.exactInteger) {
    // Allow "28930", "28.930", "28,930" -> must be strictly equal to expected integer
    const normalizedInt = /^[+-]?\d{1,3}([.,]\d{3})+$/.test(trimmed)
      ? Number(trimmed.replace(/[.,]/g, ""))
      : Number(trimmed);
    if (!Number.isInteger(normalizedInt)) {
      return { valid: false, correct: false, parsed: Number.NaN };
    }
    return {
      valid: true,
      correct: normalizedInt === expected,
      parsed: normalizedInt,
    };
  }
  const parsed = parseVnNumber(trimmed);
  if (!Number.isFinite(parsed)) {
    return { valid: false, correct: false, parsed: Number.NaN };
  }
  const tol = options.tol ?? 0.01;
  return {
    valid: true,
    correct: Math.abs(parsed - expected) <= tol,
    parsed,
  };
}
