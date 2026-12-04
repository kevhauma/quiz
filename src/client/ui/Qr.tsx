import { useEffect, useState } from "react";
import QRCode from "qrcode";

export const Qr = ({ text, className = "" }: { text: string; className?: string }) => {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(text, { type: "svg", margin: 1 }).then(setSvg);
  }, [text]);
  // The SVG string comes from the QR library, never from user input.
  return <div className={`qr bg-white ${className}`} role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
};
