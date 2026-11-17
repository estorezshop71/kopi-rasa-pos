import { describe, it, expect } from 'vitest';
import { generateQrSvg, generateQrDataUrl } from '../qrcode';

describe('qrcode generator', () => {
  it('menghasilkan svg valid untuk url meja', async () => {
    const url = 'https://pos.tecnofocus.web.id/order?table=04';
    const svg = await generateQrSvg(url);
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
    expect(svg).toContain('viewBox=');
  });

  it('menghasilkan data url base64 png', async () => {
    const url = 'https://pos.tecnofocus.web.id/order';
    const dataUrl = await generateQrDataUrl(url);
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });
});
