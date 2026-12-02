import QRCode from "qrcode";

window.enigmaQrToDataUrl = (value) =>
  QRCode.toDataURL(value, {
    width: 360,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: "#060913", light: "#FFFFFF" },
  });
