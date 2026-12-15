import type { Insiden, Komplain, LaporanVerifikasiItem } from '../types';
import { formatPdfDate, formatVerifiedDate, formatVerifiedTime, readableValue } from './pdfExport';

type Cell = string | number;

function columnWidths(headers: string[], rows: Cell[][]): { wch: number }[] {
  return headers.map((header, index) => {
    const longest = rows.reduce((max, row) => {
      const value = row[index];
      const length = value == null ? 0 : String(value).length;
      return Math.max(max, length);
    }, header.length);
    return { wch: Math.min(Math.max(longest + 2, 8), 50) };
  });
}

async function saveTableExcel(
  title: string,
  filterDescription: string,
  filePrefix: string,
  headers: string[],
  rows: Cell[][],
) {
  const XLSX = await import('xlsx');
  const generatedDate = new Date().toISOString().slice(0, 10);

  const dataSheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  dataSheet['!cols'] = columnWidths(headers, rows);
  dataSheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { c: 0, r: 0 },
      e: { c: headers.length - 1, r: rows.length },
    }),
  };

  const infoSheet = XLSX.utils.aoa_to_sheet([
    ['Judul', title],
    ['Filter', filterDescription || 'Semua data'],
    ['Total data', rows.length],
    ['Tanggal dibuat', formatPdfDate(generatedDate)],
  ]);
  infoSheet['!cols'] = [{ wch: 16 }, { wch: 80 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Data');
  XLSX.utils.book_append_sheet(workbook, infoSheet, 'Info');

  XLSX.writeFile(workbook, `${filePrefix}-${generatedDate}.xls`, { bookType: 'biff8' });
}

export async function downloadKomplainExcel(items: Komplain[], filterDescription: string) {
  const rows: Cell[][] = items.map((item, index) => [
    index + 1,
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

  await saveTableExcel(
    'List Data Komplain',
    filterDescription,
    'list-data-komplain',
    ['No.', 'Tanggal', 'Nama', 'Instalasi', 'Unit', 'Komplain', 'Grading', 'Sarana', 'Status', 'Petugas', 'Verifikasi'],
    rows,
  );
}

export async function downloadInsidenExcel(items: Insiden[], filterDescription: string) {
  const rows: Cell[][] = items.map((item, index) => [
    index + 1,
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

  await saveTableExcel(
    'List Data Insiden',
    filterDescription,
    'list-data-insiden',
    ['No.', 'Tanggal', 'Nama Pasien', 'No. RM', 'Unit', 'Jenis', 'Dampak', 'Probabilitas', 'Grading', 'Kronologi', 'Verifikasi'],
    rows,
  );
}

export async function downloadLaporanVerifikasiExcel(items: LaporanVerifikasiItem[], filterDescription: string) {
  const rows: Cell[][] = items.map((item, index) => [
    index + 1,
    item.jenis,
    formatPdfDate(item.tanggal_kejadian),
    item.subjek || '-',
    item.ringkasan || '-',
    readableValue(item.grading),
    formatVerifiedDate(item.verified_at),
    formatVerifiedTime(item.verified_at),
    item.verified_by_name || '-',
  ]);

  await saveTableExcel(
    'Laporan Data Terverifikasi',
    filterDescription,
    'laporan-terverifikasi',
    ['No.', 'Jenis', 'Tgl. Kejadian', 'Subjek', 'Ringkasan', 'Grading', 'Tgl. Verifikasi', 'Jam Verifikasi', 'Diverifikasi Oleh'],
    rows,
  );
}
