// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar, serializeAvatarSvg } from './index';

function renderSvg(props: Parameters<typeof Avatar>[0] = {}): SVGSVGElement {
  document.body.innerHTML = renderToStaticMarkup(<Avatar seed="dl" {...props} />);
  return document.querySelector('svg[role="img"]') as SVGSVGElement;
}

describe('download button', () => {
  it('is hidden by default and shown with `downloadable`', () => {
    expect(renderToStaticMarkup(<Avatar seed="dl" />)).not.toContain('Download avatar as SVG');
    expect(renderToStaticMarkup(<Avatar seed="dl" downloadable />)).toContain('Download avatar as SVG');
  });
});

describe('serializeAvatarSvg', () => {
  it('makes a standalone SVG with a solid background', () => {
    const out = serializeAvatarSvg(renderSvg(), { background: '#9287FF', shape: 'rounded' });
    expect(out.startsWith('<?xml')).toBe(true);
    expect(out).toContain('width="240"');
    expect(out).toContain('height="400"');
    expect(out).toMatch(/<rect[^>]*fill="#9287FF"[^>]*>/);
    expect(out).toContain('rx="20"');
    expect(out).not.toContain('role=');
  });

  it('turns a CSS linear-gradient into an SVG gradient', () => {
    const out = serializeAvatarSvg(renderSvg(), {
      background: 'linear-gradient(135deg, #9287FF 0%, rgb(107, 217, 233) 100%)',
      shape: 'circle',
    });
    expect(out).toContain('<linearGradient');
    expect(out).toContain('stop-color="#9287FF"');
    expect(out).toContain('stop-color="rgb(107, 217, 233)"');
    expect(out).toMatch(/<ellipse[^>]*fill="url\(#raa-bg-/);
  });

  it('leaves the background out for shape none', () => {
    const out = serializeAvatarSvg(renderSvg(), { background: '#ABCDEF', shape: 'none' });
    expect(out).not.toContain('#ABCDEF');
  });
});
