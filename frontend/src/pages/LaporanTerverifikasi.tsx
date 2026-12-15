import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { laporanAPI } from '../api/client';
import type { LaporanVerifikasiItem, LaporanVerifikasiResponse } from '../types';
import { DownloadIcon } from '../components/icons';
import { downloadLaporanVerifikasiPdf, formatPdfDate, formatVerifiedDate, formatVerifiedTime, readableValue } from '../utils/pdfExport';
import { downloadLaporanVerifikasiExcel } from '../utils/excelExport';

function gradingClass(value?: string) {
  switch (value) {
    case 'Biru':
      return 'bg-blue-100 text-blue-700';
    case 'Hijau':
      return 'bg-green-100 text-green-700';
    case 'Kuning':
      return 'bg-yellow-100 text-yellow-700';
    case 'Merah':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-gray-100 text-gray-600';
  }
}

export default function LaporanTerverifikasi() {
  const [data, setData] = useState<LaporanVerifikasiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jenis, setJenis] = useState('semua');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [search, setSearch] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const navigate = useNavigate();

  const fetchData = () => {
    setLoading(true);
    setError('');
    laporanAPI.terverifikasi({
      jenis,
      dari: dari || undefined,
      sampai: sampai || undefined,
    })
      .then((res) => setData(res.data))
      .catch(() => {
        setError('Gagal memuat laporan verifikasi. Silakan coba lagi.');
        setData(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [jenis, dari, sampai]);

  const filtered = useMemo(() => {
    const items = data?.items ?? [];
    const keyword = search.trim().toLowerCase();
    if (!keyword) return items;
    return items.filter((item) =>
      [item.jenis, item.subjek, item.ringkasan, item.verified_by_name, item.grading]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword)),
    );
  }, [data, search]);

  const totalKomplain = filtered.filter((item) => item.jenis === 'Komplain').length;
  const totalInsiden = filtered.filter((item) => item.jenis === 'Insiden').length;

  const filterDescription = () => {
    const parts = [
      `Jenis: ${jenis === 'semua' ? 'Semua' : jenis}`,
      dari || sampai
        ? `Periode verifikasi: ${dari ? formatPdfDate(dari) : '...'} s.d. ${sampai ? formatPdfDate(sampai) : '...'}`
        : 'Periode verifikasi: semua',
      search.trim() ? `Pencarian: ${search.trim()}` : '',
    ];
    return parts.filter(Boolean).join('; ');
  };

  const handleDownloadPdf = async () => {
    if (filtered.length === 0) {
      alert('Tidak ada data terverifikasi untuk diunduh.');
      return;
    }
    setDownloadingPdf(true);
    try {
      await downloadLaporanVerifikasiPdf(filtered, filterDescription());
    } catch {
      alert('PDF laporan gagal dibuat. Silakan coba lagi.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (filtered.length === 0) {
      alert('Tidak ada data terverifikasi untuk diunduh.');
      return;
    }
    setDownloadingExcel(true);
    try {
      await downloadLaporanVerifikasiExcel(filtered, filterDescription());
    } catch {
      alert('File Excel laporan gagal dibuat. Silakan coba lagi.');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const resetFilter = () => {
    setJenis('semua');
    setDari('');
    setSampai('');
    setSearch('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Laporan Terverifikasi</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Daftar komplain dan insiden yang sudah diverifikasi beserta tanggal, jam, dan verifikatornya.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf || loading || filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium disabled:opacity-50"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <DownloadIcon size={17} />
            {downloadingPdf ? 'Menyiapkan PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={downloadingExcel || loading || filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium disabled:opacity-50"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <DownloadIcon size={17} />
            {downloadingExcel ? 'Menyiapkan Excel...' : 'Download Excel'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border p-3 flex gap-3 flex-wrap items-end" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Jenis</label>
          <select
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
            className="px-3 py-2 border rounded-lg text-sm"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <option value="semua">Semua</option>
            <option value="komplain">Komplain</option>
            <option value="insiden">Insiden</option>
          </select>
        </div>
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Tanggal verifikasi dari</label>
          <input
            type="date"
            value={dari}
            onChange={(e) => setDari(e.target.value)}
            className="px-3 py-2 border rounded-lg text-sm"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Sampai</label>
          <input
            type="date"
            value={sampai}
            onChange={(e) => setSampai(e.target.value)}
            className="px-3 py-2 border rounded-lg text-sm"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Pencarian</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari subjek, ringkasan, atau verifikator..."
            className="w-full px-3 py-2 border rounded-lg text-sm"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>
        <button
          type="button"
          onClick={resetFilter}
          className="px-4 py-2 rounded-lg text-sm"
          style={{ background: 'var(--hover-bg)', color: 'var(--text-primary)' }}
        >
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total terverifikasi', value: filtered.length },
          { label: 'Komplain', value: totalKomplain },
          { label: 'Insiden', value: totalInsiden },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border p-4" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{card.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{card.value}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10" style={{ color: 'var(--text-secondary)' }}>Memuat data...</div>
      ) : error ? (
        <div className="rounded-xl border p-6 text-center" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: '#ef4444' }}>
          {error}
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b" style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border-color)' }}>
                <tr>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>No.</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Jenis</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Tgl. Kejadian</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Subjek</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Ringkasan</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Grading</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Tgl. Verifikasi</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Jam Verifikasi</th>
                  <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Diverifikasi Oleh</th>
                  <th className="text-right p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {filtered.map((item: LaporanVerifikasiItem, index) => (
                  <tr key={`${item.jenis}-${item.id}`} style={{ color: 'var(--text-primary)' }}>
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.jenis === 'Komplain' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {item.jenis}
                      </span>
                    </td>
                    <td className="p-3 whitespace-nowrap">{formatPdfDate(item.tanggal_kejadian)}</td>
                    <td className="p-3 max-w-[160px] truncate" title={item.subjek || '-'}>{item.subjek || '-'}</td>
                    <td className="p-3 max-w-[260px] truncate" title={item.ringkasan || '-'}>{item.ringkasan || '-'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${gradingClass(item.grading)}`}>
                        {readableValue(item.grading)}
                      </span>
                    </td>
                    <td className="p-3 whitespace-nowrap">{formatVerifiedDate(item.verified_at)}</td>
                    <td className="p-3 whitespace-nowrap">{formatVerifiedTime(item.verified_at)}</td>
                    <td className="p-3">{item.verified_by_name || '-'}</td>
                    <td className="p-3 text-right">
                      <button onClick={() => navigate(item.link)} className="text-blue-600 hover:text-blue-800">
                        Lihat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
              Belum ada data yang terverifikasi sesuai filter.
            </div>
          )}
          <div className="flex items-center justify-between p-3 border-t" style={{ borderColor: 'var(--border-color)', background: 'var(--sidebar-bg)' }}>
            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total: {filtered.length} data</span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Diurutkan dari verifikasi terbaru</span>
          </div>
        </div>
      )}
    </div>
  );
}
