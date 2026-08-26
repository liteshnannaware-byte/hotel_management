import QRCode from 'qrcode';

export async function generateUpiQr({ upiId = 'sarkarhotel@upi', restaurantName = 'SARKAR HOTEL', amount = 0, billNumber = '' }) {
  const formattedAmount = Number(amount).toFixed(2);
  // NPCI Unified Payments Interface Standard URI format
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(restaurantName)}&am=${formattedAmount}&cu=INR&tn=${encodeURIComponent(`Bill ${billNumber}`)}`;
  
  try {
    const qrDataUrl = await QRCode.toDataURL(upiUri, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 280,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });

    return {
      upiUri,
      qrDataUrl,
      upiId,
      amount: formattedAmount,
      billNumber
    };
  } catch (err) {
    console.error('QR Code Generation Error:', err);
    return {
      upiUri,
      qrDataUrl: '',
      upiId,
      amount: formattedAmount,
      billNumber
    };
  }
}
