import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar, AVATAR_OPTIONS, genConfig } from './index';

describe('genConfig', () => {
  it('is deterministic for a seed', () => {
    expect(genConfig('alice')).toEqual(genConfig('alice'));
    expect(genConfig('alice')).not.toEqual(genConfig('bob'));
  });

  it('keeps given values and fills the rest', () => {
    const c = genConfig({ seed: 'x', topStyle: 'blazer', shoeColor: '#123456' });
    expect(c.topStyle).toBe('blazer');
    expect(c.shoeColor).toBe('#123456');
    expect(c.faceColor).toBe(genConfig('x').faceColor);
  });

  it('picks sex-appropriate defaults', () => {
    for (let i = 0; i < 50; i++) {
      const c = genConfig({ seed: `w${i}`, sex: 'woman' });
      expect(c.facialHairStyle).toBe('none');
    }
  });

  it('makes gradient backgrounds on request', () => {
    expect(genConfig({ seed: 'g', isGradient: true }).bgColor).toMatch(/^linear-gradient/);
  });
});

describe('Avatar', () => {
  it('renders the same markup for the same props', () => {
    const a = renderToStaticMarkup(<Avatar seed="s" />);
    expect(a).toContain('<svg');
    expect(renderToStaticMarkup(<Avatar seed="s" />)).toBe(a);
  });

  it('renders every value of every option', () => {
    for (const [key, values] of Object.entries(AVATAR_OPTIONS)) {
      for (const v of values) {
        const html = renderToStaticMarkup(<Avatar seed="all" {...{ [key]: v }} />);
        expect(html, `${key}=${v}`).toContain('<svg');
        expect(html, `${key}=${v}`).not.toContain('NaN');
      }
    }
  });
});
