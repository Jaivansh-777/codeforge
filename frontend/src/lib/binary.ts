import type { BinaryResponse } from './types';

// Same fields as POST /api/binary, worked out in the browser so the converter
// answers on every keystroke. BigInt keeps long inputs exact.
export function describeBinary(input: string): (Omit<BinaryResponse, 'decimal'> & { decimal: string }) | null {
  const bits = input.replace(/\s/g, '');
  if (!bits || !/^[01]+$/.test(bits)) return null;
  const n = BigInt('0b' + bits);
  let ascii: string | null = null;
  if (bits.length % 8 === 0) {
    const codes = (bits.match(/.{8}/g) ?? []).map(b => parseInt(b, 2));
    if (codes.every(c => c >= 32 && c < 127)) ascii = String.fromCharCode(...codes);
  }
  return {
    binary: bits,
    decimal: n.toString(),
    hex: n.toString(16).toUpperCase(),
    octal: n.toString(8),
    ascii,
    length: bits.length,
    nibbles: Math.ceil(bits.length / 4),
    bytes: Math.ceil(bits.length / 8),
  };
}
