import type { AxiosResponse } from 'axios';
import type { Insiden, Komplain, LaporanVerifikasiItem, PageResponse } from '../types';

type FilterParams = Record<string, string | number | undefined>;

export async function fetchAllPages<T>(
  request: (params: FilterParams) => Promise<AxiosResponse<PageResponse<T>>>,
  filters: FilterParams,
): Promise<T[]> {
  const firstResponse = await request({ ...filters, page: 1, size: 100 });
  const firstPage = firstResponse.data;
  const items = [...firstPage.items];

  for (let page = 2; page <= firstPage.pages; page += 1) {
    const response = await request({ ...filters, page, size: 100 });
    items.push(...response.data.items);
  }

  return items;
}

export function readableValue(value?: string): string {
  return value ? value.replace(/_/g, ' ') : '-';
}

export function formatPdfDate(value?: string): string {
  if (!value) return '-';
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function formatVerifiedDate(value?: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatVerifiedTime(value?: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

async function saveTablePdf(
  title: string,
  filterDescription: string,
  filePrefix: string,
  headers: string[],
  rows: string[][],
) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, pageWidth / 2, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const detail = `Filter: ${filterDescription || 'Semua data'}`;
  const detailLines = doc.splitTextToSize(detail, pageWidth - 28) as string[];
  doc.text(detailLines, 14, 21);
  const totalY = 21 + detailLines.length * 4;
  doc.text(`Total data: ${rows.length}`, 14, totalY);

  autoTable(doc, {
    startY: totalY + 4,
    head: [headers],
    body: rows,
    theme: 'grid',
    margin: { top: 12, right: 8, bottom: 14, left: 8 },
    styles: {
      font: 'helvetica',
      fontSize: 7,
      cellPadding: 1.5,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [30, 64, 175],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    didDrawPage: () => {
      const pageNumber = doc.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(90);
      doc.text(`Halaman ${pageNumber}`, pageWidth / 2, pageHeight - 6, { align: 'center' });
    },
  });

  const generatedDate = new Date().toISOString().slice(0, 10);
  doc.save(`${filePrefix}-${generatedDate}.pdf`);
}

export async function downloadKomplainPdf(items: Komplain[], filterDescription: string) {
  const rows = items.map((item, index) => [
    String(index + 1),
    formatPdfDate(item.tanggal_diterima),
    item.nama || '-',
    item.instalasi || '-',
    item.unit_ruang || '-',
    item.komplain || '-',
    readableValue(item.grading),
    readableValue(item.sarana_komplain),
    readableValue(item.status_waktu),
    item.nama_petugas || '-',
    item.is_verified ? 'Terverifikasi' : 'Belum',
  ]);

  await saveTablePdf(
    'List Data Komplain',
    filterDescription,
    'list-data-komplain',
    ['No.', 'Tanggal', 'Nama', 'Instalasi', 'Unit', 'Komplain', 'Grading', 'Sarana', 'Status', 'Petugas', 'Verifikasi'],
    rows,
  );
}

export async function downloadInsidenPdf(items: Insiden[], filterDescription: string) {
  const rows = items.map((item, index) => [
    String(index + 1),
    formatPdfDate(item.tgl_kejadian),
    item.nama_pasien || '-',
    item.no_rm || '-',
    item.unit_tempat_insiden || '-',
    readableValue(item.jenis_insiden),
    readableValue(item.dampak_pasien),
    readableValue(item.probabilitas),
    readableValue(item.grading_risiko),
    item.kronologi_insiden || '-',
    item.is_verified ? 'Terverifikasi' : 'Belum',
  ]);

  await saveTablePdf(
    'List Data Insiden',
    filterDescription,
    'list-data-insiden',
    ['No.', 'Tanggal', 'Nama Pasien', 'No. RM', 'Unit', 'Jenis', 'Dampak', 'Probabilitas', 'Grading', 'Kronologi', 'Verifikasi'],
    rows,
  );
}

export async function downloadInsidenInvestigasiPdf(item: Insiden) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FORM INVESTIGASI SEDERHANA', pageWidth / 2, 16, { align: 'center' });
  doc.text('INSIDEN KESELAMATAN PASIEN (IKP)', pageWidth / 2, 22, { align: 'center' });

  const labelCell = (content: string) => ({
    content,
    styles: { fontStyle: 'bold' as const, fillColor: [241, 245, 249] as [number, number, number] },
  });
  const valueCell = (content: string) => ({ content: content || '-' });
  const fullValueCell = (content: string) => ({ content: content || '-', colSpan: 3 });

  const body: any[][] = [
    [labelCell('No. Insiden:'), valueCell(item.no_investigasi || ''), labelCell('Grading Risiko:'), valueCell(item.grading_risiko || '')],
    [labelCell('Tanggal Kejadian:'), valueCell(formatPdfDate(item.tgl_kejadian)), labelCell('Jenis Insiden:'), valueCell(item.jenis_insiden || '')],
    [labelCell('Lokasi Kejadian:'), valueCell(item.unit_tempat_insiden || item.tempat_insiden || ''), labelCell('Unit Kerja / Penyebab:'), valueCell(item.unit_penyebab || '')],
    [labelCell('Judul/Deskripsi:'), valueCell(item.kronologi_insiden || ''), labelCell('Akibat / Dampak:'), valueCell(readableValue(item.dampak_pasien))],
    [labelCell('Penyebab Langsung:'), fullValueCell(item.penyebab_langsung || '')],
    [labelCell('Akar Masalah (Why):'), fullValueCell(item.akar_masalah || '')],
    [labelCell('Rekomendasi:'), fullValueCell(item.rekomendasi || '')],
    [labelCell('Tindak Lanjut:'), fullValueCell(item.tindak_lanjut_investigasi || '')],
  ];

  autoTable(doc, {
    startY: 28,
    body,
    theme: 'grid',
    margin: { left: 14, right: 14 },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2,
      overflow: 'linebreak',
      valign: 'top',
      lineColor: [170, 170, 170],
      lineWidth: 0.1,
    },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 54 },
      2: { cellWidth: 32 },
      3: { cellWidth: 64 },
    },
  });

  let y = (doc as any).lastAutoTable.finalY + 10;
  if (y > pageHeight - 60) {
    doc.addPage();
    y = 20;
  }

  const leftX = 16;
  const rightX = 112;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Ketua Tim Investigasi Sederhana', leftX, y);
  doc.text('Tim Investigasi Sederhana', rightX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const unit = item.unit_penyebab || item.unit_tempat_insiden || '';
  if (unit) doc.text(`Unit ${unit}`, leftX, y + 5);

  const ketua = item.ketua_tim || '...............................';
  doc.text(`Ketua : ${ketua}`, rightX, y + 5);
  doc.text('Anggota :', rightX, y + 10);

  const anggota = (item.anggota_tim || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (anggota.length > 0) {
    anggota.forEach((nama, index) => {
      doc.text(`${index + 1}. ${nama}`, rightX + 4, y + 15 + index * 5);
    });
  } else {
    doc.text('1. ...............................', rightX + 4, y + 15);
  }

  const signatureY = y + 30;
  doc.text(ketua, leftX, signatureY);

  const generatedDate = new Date().toISOString().slice(0, 10);
  doc.save(`form-investigasi-${item.no_investigasi?.replace(/\//g, '-') || item.id}-${generatedDate}.pdf`);
}

export async function downloadLaporanVerifikasiPdf(items: LaporanVerifikasiItem[], filterDescription: string) {
  const rows = items.map((item, index) => [
    String(index + 1),
    item.jenis,
    formatPdfDate(item.tanggal_kejadian),
    item.subjek || '-',
    item.ringkasan || '-',
    readableValue(item.grading),
    formatVerifiedDate(item.verified_at),
    formatVerifiedTime(item.verified_at),
    item.verified_by_name || '-',
  ]);

  await saveTablePdf(
    'Laporan Data Terverifikasi',
    filterDescription,
    'laporan-terverifikasi',
    ['No.', 'Jenis', 'Tgl. Kejadian', 'Subjek', 'Ringkasan', 'Grading', 'Tgl. Verifikasi', 'Jam Verifikasi', 'Diverifikasi Oleh'],
    rows,
  );
}
