import QRCode from "qrcode";

export async function generateQrDataUri(claimCode: string): Promise<string> {
  return QRCode.toDataURL(claimCode);
}

export function generateClaimCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
