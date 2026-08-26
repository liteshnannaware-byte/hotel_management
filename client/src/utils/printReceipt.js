export function triggerPrintReceipt() {
  const receiptElem = document.getElementById('printable-receipt');
  if (!receiptElem) {
    window.print();
    return;
  }

  // Remove any previous print iframe
  const oldIframe = document.getElementById('receipt-print-frame');
  if (oldIframe) {
    document.body.removeChild(oldIframe);
  }

  // Create clean, isolated printing iframe
  const iframe = document.createElement('iframe');
  iframe.id = 'receipt-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const receiptHtml = receiptElem.innerHTML;

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>SARKAR HOTEL RECEIPT</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 3mm 4mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            font-size: 12px;
            line-height: 1.35;
            color: #000000;
            background: #ffffff;
            width: 72mm;
            max-width: 72mm;
            margin: 0 auto;
            padding: 4px 0;
          }
          h2 {
            font-size: 18px;
            font-weight: 900;
            text-align: center;
            margin: 0;
            color: #000;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            color: #000;
          }
          strong, b {
            font-weight: 900;
          }
        </style>
      </head>
      <body>
        <div>
          ${receiptHtml}
        </div>
      </body>
    </html>
  `);
  doc.close();

  // Trigger print after iframe renders
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.error('Iframe print error:', e);
      window.print();
    }
  }, 250);
}

export function exportTableToCSV(filename, rows) {
  const processRow = (row) => {
    let finalVal = '';
    for (let j = 0; j < row.length; j++) {
      let innerValue = row[j] === null || row[j] === undefined ? '' : row[j].toString();
      if (row[j] instanceof Date) {
        innerValue = row[j].toLocaleString();
      }
      let result = innerValue.replace(/"/g, '""');
      if (result.search(/("|,|\n)/g) >= 0) result = '"' + result + '"';
      if (j > 0) finalVal += ',';
      finalVal += result;
    }
    return finalVal + '\n';
  };

  let csvFile = '';
  for (let i = 0; i < rows.length; i++) {
    csvFile += processRow(rows[i]);
  }

  const blob = new Blob([csvFile], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
