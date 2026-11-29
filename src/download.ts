import { VIEW_H, VIEW_W } from './geometry';
import type { Shape } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface SvgExportOptions {
  /** CSS background of the avatar: a colour or a `linear-gradient(...)`. Omit for a transparent file. */
  background?: string;
  /** Frame shape to cut the background to. Default `rounded`. */
  shape?: Shape;
}

/** Split on commas that are not inside parentheses, e.g. `rgb(1, 2, 3)`. */
function splitTopLevel(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of input) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const DIRECTIONS: Record<string, number> = {
  'to top': 0,
  'to top right': 45,
  'to right': 90,
  'to bottom right': 135,
  'to bottom': 180,
  'to bottom left': 225,
  'to left': 270,
  'to top left': 315,
};

/**
 * Turn a CSS background into an SVG fill. Gradients become a `<linearGradient>` added to `defs`.
 * Returns `null` for backgrounds SVG cannot draw (images, radial gradients...).
 */
function toSvgFill(background: string, defs: Element): string | null {
  const value = background.trim();
  const gradient = /^linear-gradient\((.*)\)$/is.exec(value);
  if (!gradient) {
    if (/^(url|radial-gradient|conic-gradient|repeating-)/i.test(value)) return null;
    return value;
  }

  const args = splitTopLevel(gradient[1]);
  let angle = 180;
  const first = args[0]?.toLowerCase();
  const deg = first ? /^(-?[\d.]+)deg$/.exec(first) : null;
  if (deg) {
    angle = parseFloat(deg[1]);
    args.shift();
  } else if (first && first in DIRECTIONS) {
    angle = DIRECTIONS[first];
    args.shift();
  }
  if (args.length === 0) return null;

  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad) / 2;
  const dy = -Math.cos(rad) / 2;
  const id = `raa-bg-${Math.random().toString(36).slice(2, 10)}`;
  const el = defs.ownerDocument.createElementNS(SVG_NS, 'linearGradient');
  el.setAttribute('id', id);
  el.setAttribute('x1', String(0.5 - dx));
  el.setAttribute('y1', String(0.5 - dy));
  el.setAttribute('x2', String(0.5 + dx));
  el.setAttribute('y2', String(0.5 + dy));

  args.forEach((stop, i) => {
    const m = /^(.*?)(?:\s+(-?[\d.]+)%)?$/.exec(stop)!;
    const offset = m[2] !== undefined ? parseFloat(m[2]) : args.length === 1 ? 0 : (i / (args.length - 1)) * 100;
    const s = defs.ownerDocument.createElementNS(SVG_NS, 'stop');
    s.setAttribute('offset', `${offset}%`);
    s.setAttribute('stop-color', m[1].trim());
    el.appendChild(s);
  });
  defs.appendChild(el);
  return `url(#${id})`;
}

/** Serialise a rendered avatar `<svg>` into a standalone SVG document, background included. */
export function serializeAvatarSvg(svg: SVGSVGElement, { background, shape = 'rounded' }: SvgExportOptions = {}): string {
  const doc = svg.ownerDocument;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('width', String(VIEW_W));
  clone.setAttribute('height', String(VIEW_H));
  clone.removeAttribute('style');
  clone.removeAttribute('role');
  clone.removeAttribute('aria-label');

  if (background && shape !== 'none') {
    const defs = doc.createElementNS(SVG_NS, 'defs');
    const fill = toSvgFill(background, defs);
    if (fill) {
      let bg: Element;
      if (shape === 'circle') {
        bg = doc.createElementNS(SVG_NS, 'ellipse');
        bg.setAttribute('cx', String(VIEW_W / 2));
        bg.setAttribute('cy', String(VIEW_H / 2));
        bg.setAttribute('rx', String(VIEW_W / 2));
        bg.setAttribute('ry', String(VIEW_H / 2));
      } else {
        bg = doc.createElementNS(SVG_NS, 'rect');
        bg.setAttribute('width', String(VIEW_W));
        bg.setAttribute('height', String(VIEW_H));
        if (shape === 'rounded') bg.setAttribute('rx', '20');
      }
      bg.setAttribute('fill', fill);
      // Keep <title> first, then the background under everything else.
      const anchor = clone.firstElementChild?.tagName.toLowerCase() === 'title' ? clone.firstElementChild.nextSibling : clone.firstChild;
      clone.insertBefore(bg, anchor);
      if (defs.childNodes.length) clone.insertBefore(defs, bg);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

/** Save a rendered avatar `<svg>` as a `.svg` file in the browser. */
export function downloadAvatarSvg(svg: SVGSVGElement, fileName = 'avatar.svg', options?: SvgExportOptions): void {
  const blob = new Blob([serializeAvatarSvg(svg, options)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = svg.ownerDocument.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.svg') ? fileName : `${fileName}.svg`;
  a.style.display = 'none';
  svg.ownerDocument.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
