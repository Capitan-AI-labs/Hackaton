// QR en SVG (paquete qrcode, sin red).
import QRCode from "qrcode";

export async function qrSvg(texto: string, color = "#0E0E10", fondo = "#FFFFFF"): Promise<string> {
  return QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: color, light: fondo } });
}
