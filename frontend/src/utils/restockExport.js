/**
 * Ekspor daftar belanja restock ke Excel (.xlsx) dan PDF.
 *
 * Library (exceljs, jspdf) dimuat secara dinamis saat tombol diklik
 * agar tidak menambah ukuran bundle awal PWA.
 */

import { formatDate } from './dateFormat';

const BRAND = {
  espresso: '4A1C12',
  cream: 'FAF8F5',
  ink: '291D1A',
  muted: '6E625E',
  border: 'E7E2DC',
};

const STATUS_LABEL = {
  aman: 'Aman',
  menipis: 'Menipis',
  habis: 'Habis',
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** Tanggal lokal (bukan UTC) agar nama file tidak mundur sehari sebelum jam 07.00 WIB. */
function getLocalDateString(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDisplayDate(isoDate) {
  return formatDate(isoDate);
}

/**
 * Normalisasi item restock menjadi baris daftar belanja.
 * Item dengan kuantitas 0 (sudah diputuskan GM untuk tidak dibeli) tidak ikut diekspor.
 * Baris diurutkan per supplier agar mudah dipakai saat belanja/pemesanan.
 */
export function buildRestockRows(items = [], getQty) {
  return items
    .map((item) => {
      const rawQty = getQty ? getQty(item) : item.recommended_qty;
      return {
        id: item.id || '',
        name: item.name || '',
        status: STATUS_LABEL[item.stock_status] || item.stock_status || '-',
        qty: Number(rawQty) || 0,
        unit: item.unit || '',
        supplier: item.supplier_name || item.supplier_id || '-',
        supplierPhone: item.supplier_phone || '',
        menus: Array.isArray(item.affected_menus)
          ? item.affected_menus.join(', ')
          : '',
        reason: item.reason || '',
      };
    })
    .filter((row) => row.qty > 0)
    .sort(
      (a, b) =>
        a.supplier.localeCompare(b.supplier, 'id') ||
        a.name.localeCompare(b.name, 'id')
    );
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Mengunduh daftar belanja restock sebagai file Excel (.xlsx).
 * Bisa dibuka di Microsoft Excel, Google Sheets, maupun WPS.
 */
export async function exportRestockToExcel({ items = [], getQty, summary = '' }) {
  const rows = buildRestockRows(items, getQty);
  if (!rows.length) return false;

  const { default: ExcelJS } = await import('exceljs');
  const date = getLocalDateString();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hidji Stock';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Daftar Restock', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  sheet.columns = [
    { key: 'no', width: 5 },
    { key: 'id', width: 10 },
    { key: 'name', width: 26 },
    { key: 'status', width: 11 },
    { key: 'qty', width: 10 },
    { key: 'unit', width: 10 },
    { key: 'supplier', width: 28 },
    { key: 'supplierPhone', width: 16 },
    { key: 'menus', width: 32 },
    { key: 'reason', width: 48 },
  ];
  const lastCol = 'J';

  sheet.mergeCells(`A1:${lastCol}1`);
  sheet.getCell('A1').value = 'Daftar Belanja Restock — Hidji Coffee & Matcha';
  sheet.getCell('A1').font = { bold: true, size: 14, color: { argb: `FF${BRAND.espresso}` } };

  sheet.mergeCells(`A2:${lastCol}2`);
  sheet.getCell('A2').value = `Tanggal: ${formatDisplayDate(date)} • Total item: ${rows.length}`;
  sheet.getCell('A2').font = { size: 10, color: { argb: `FF${BRAND.muted}` } };

  if (summary) {
    sheet.mergeCells(`A3:${lastCol}3`);
    sheet.getCell('A3').value = summary;
    sheet.getCell('A3').alignment = { wrapText: true, vertical: 'top' };
    sheet.getRow(3).height = 32;
  }

  const headerRow = sheet.getRow(4);
  headerRow.values = [
    'No',
    'Kode',
    'Nama Bahan',
    'Status',
    'Jumlah',
    'Satuan',
    'Supplier',
    'No. HP Supplier',
    'Menu Terdampak',
    'Alasan',
  ];
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: `FF${BRAND.cream}` } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${BRAND.espresso}` } };
    cell.alignment = { vertical: 'middle' };
  });
  headerRow.height = 20;

  rows.forEach((row, index) => {
    const excelRow = sheet.addRow({ no: index + 1, ...row });
    excelRow.alignment = { vertical: 'top', wrapText: true };
    excelRow.getCell('qty').font = { bold: true };
    excelRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = { bottom: { style: 'thin', color: { argb: `FF${BRAND.border}` } } };
    });
  });

  sheet.autoFilter = { from: 'A4', to: `${lastCol}${4 + rows.length}` };

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `daftar-restock-hidji-${date}.xlsx`
  );
  return true;
}

/**
 * Mengunduh daftar belanja restock sebagai file PDF (A4 landscape),
 * siap dicetak atau dikirim ke supplier.
 */
export async function exportRestockToPdf({ items = [], getQty, summary = '' }) {
  const rows = buildRestockRows(items, getQty);
  if (!rows.length) return false;

  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const date = getLocalDateString();

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(`#${BRAND.espresso}`);
  doc.text('Daftar Belanja Restock - Hidji Coffee & Matcha', marginX, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(`#${BRAND.muted}`);
  doc.text(`Tanggal: ${formatDisplayDate(date)}  |  Total item: ${rows.length}`, marginX, 22);

  doc.setDrawColor(`#${BRAND.espresso}`);
  doc.setLineWidth(0.5);
  doc.line(marginX, 25, pageWidth - marginX, 25);

  let startY = 30;
  if (summary) {
    doc.setFontSize(9.5);
    doc.setTextColor(`#${BRAND.ink}`);
    const lines = doc.splitTextToSize(summary, pageWidth - marginX * 2);
    doc.text(lines, marginX, startY);
    startY += lines.length * 4.5 + 3;
  }

  autoTable(doc, {
    startY,
    margin: { left: marginX, right: marginX },
    head: [['No', 'Kode', 'Nama Bahan', 'Status', 'Jumlah', 'Supplier', 'Menu Terdampak', 'Alasan']],
    body: rows.map((row, index) => [
      index + 1,
      row.id,
      row.name,
      row.status,
      `${row.qty} ${row.unit}`.trim(),
      row.supplierPhone ? `${row.supplier}\n${row.supplierPhone}` : row.supplier,
      row.menus || '-',
      row.reason || '-',
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2,
      textColor: `#${BRAND.ink}`,
      lineColor: `#${BRAND.border}`,
      lineWidth: 0.2,
      valign: 'top',
    },
    headStyles: {
      fillColor: `#${BRAND.espresso}`,
      textColor: `#${BRAND.cream}`,
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: `#${BRAND.cream}` },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 16 },
      2: { cellWidth: 36, fontStyle: 'bold' },
      3: { cellWidth: 18 },
      4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 40 },
      6: { cellWidth: 50 },
    },
    didDrawPage: () => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(`#${BRAND.muted}`);
      doc.text(
        `Halaman ${doc.getCurrentPageInfo().pageNumber}`,
        pageWidth - marginX,
        pageHeight - 6,
        { align: 'right' }
      );
      doc.text('Dibuat dari Hidji Stock', marginX, pageHeight - 6);
    },
  });

  doc.save(`daftar-restock-hidji-${date}.pdf`);
  return true;
}
