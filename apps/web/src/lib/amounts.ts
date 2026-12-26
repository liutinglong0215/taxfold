// Monetary UI validation uses integer cents; backend remains the authority for posting.
export function cents(value: string | number): number {
  const text = String(value).trim();
  const match = /^(-?)(\d+)(?:\.(\d{0,2}))?$/.exec(text);
  if (!match) throw new Error('Amount must use at most two decimal places');
  const amount = Number(match[2]) * 100 + Number((match[3] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(amount) || amount >= 100_000_000_000_000) throw new Error('Amount exceeds the supported precision');
  return match[1] ? -amount : amount;
}

export function decimalAmount(value: number): string {
  if (!Number.isSafeInteger(value)) throw new Error('Unsafe cent amount');
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
