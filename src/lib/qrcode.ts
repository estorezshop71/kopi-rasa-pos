import QRCode from 'qrcode';

export interface QrOptions {
  margin?: number;
  width?: number;
  color?: {
    dark?: string;
    light?: string;
  };
}

export async function generateQrSvg(text: string, options?: QrOptions): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: options?.margin ?? 1,
    width: options?.width ?? 280,
    color: {
      dark: options?.color?.dark ?? '#2b1810',
      light: options?.color?.light ?? '#ffffff',
    },
  });
}

export async function generateQrDataUrl(text: string, options?: QrOptions): Promise<string> {
  return QRCode.toDataURL(text, {
    margin: options?.margin ?? 1,
    width: options?.width ?? 320,
    color: {
      dark: options?.color?.dark ?? '#2b1810',
      light: options?.color?.light ?? '#ffffff',
    },
  });
}
