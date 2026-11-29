/**
 * Lighten (amount > 0) or darken (amount < 0) a hex colour by a fraction in [-1, 1].
 * Non-hex colours are returned unchanged.
 */
export function shade(color: string, amount: number): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  let hex = m[1];
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const num = parseInt(hex, 16);
  const channels = [num >> 16, (num >> 8) & 255, num & 255].map((c) =>
    Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount))),
  );
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** True when the colour is light, so details on it should be dark. */
export function isLight(color: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(shade(color, 0));
  if (!m) return false;
  const num = parseInt(m[1], 16);
  const [r, g, b] = [num >> 16, (num >> 8) & 255, num & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 180;
}
