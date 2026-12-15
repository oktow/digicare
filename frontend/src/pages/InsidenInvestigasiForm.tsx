import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { insidenAPI } from '../api/client';
import type { Insiden } from '../types';
import { useAuth } from '../api/AuthContext';
import { ArrowLeftIcon, DownloadIcon } from '../components/icons';
import { downloadInsidenInvestigasiPdf, readableValue } from '../utils/pdfExport';

const inputStyle = { background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' } as const;

const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function formatDate(dateStr?: string) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

const GRADING_STYLE: Record<string, { bg: string; fg: string }> = {
  Biru: { bg: '#2563eb', fg: '#ffffff' },
  Hijau: { bg: '#22c55e', fg: '#ffffff' },
  Kuning: { bg: '#eab308', fg: '#000000' },
  Merah: { bg: '#ef4444', fg: '#ffffff' },
};

export default function InsidenInvestigasiForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<Insiden | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tanggal_investigasi: '',
    penyebab_langsung: '',
    akar_masalah: '',
    rekomendasi: '',
    tindak_lanjut_investigasi: '',
    ketua_tim: '',
    anggota_tim: '',
  });

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    insidenAPI.get(Number(id))
      .then((res) => {
        const d = res.data as Insiden;
        setData(d);
        setForm({
          tanggal_investigasi: d.tanggal_investigasi || '',
          penyebab_langsung: d.penyebab_langsung || '',
          akar_masalah: d.akar_masalah || '',
          rekomendasi: d.rekomendasi || '',
          tindak_lanjut_investigasi: d.tindak_lanjut_investigasi || '',
          ketua_tim: d.ketua_tim || '',
          anggota_tim: d.anggota_tim || '',
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const isVerified = !!data?.is_verified;
  const canEdit = !!data && !isVerified && (
    user?.role === 'admin' ||
    (user?.role === 'petugas' && data.created_by != null && Number(data.created_by) === user.id)
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !canEdit) return;
    setSaving(true);
    try {
      const res = await insidenAPI.update(data.id, {
        ...form,
        tanggal_investigasi: form.tanggal_investigasi || null,
      });
      setData(res.data as Insiden);
      alert('Form investigasi tersimpan.');
    } catch {
      alert('Gagal menyimpan form investigasi.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-10" style={{ color: 'var(--text-secondary)' }}>Memuat data...</div>;
  }
  if (!data) {
    return <div className="text-center py-10 text-red-500">Insiden tidak ditemukan</div>;
  }

  const required = data.grading_risiko === 'Biru' || data.grading_risiko === 'Hijau';
  const gs = data.grading_risiko ? GRADING_STYLE[data.grading_risiko] : null;
  const status = data.status_investigasi;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => navigate(`/insiden/${data.id}`)}
            className="p-2 border rounded-lg" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
            <ArrowLeftIcon size={18} />
          </button>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Form Investigasi Sederhana (IKP)</h1>
        </div>
        <button type="button" onClick={() => downloadInsidenInvestigasiPdf(data)}
          className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
          <DownloadIcon size={17} />
          Cetak PDF
        </button>
      </div>

      {!required && (
        <div className="px-4 py-3 rounded-lg border text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
          Form Investigasi Sederhana hanya diperlukan untuk insiden dengan grading risiko Biru atau Hijau.
        </div>
      )}

      <div className="p-4 rounded-xl border grid grid-cols-2 gap-x-6 gap-y-2 text-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <SummaryRow label="No. Insiden" value={data.no_investigasi || 'Dibuat otomatis saat disimpan'} />
        <SummaryRow label="Tanggal Kejadian" value={formatDate(data.tgl_kejadian)} />
        <SummaryRow label="Lokasi Kejadian" value={data.unit_tempat_insiden || data.tempat_insiden || '-'} />
        <SummaryRow label="Jenis Insiden" value={data.jenis_insiden || '-'} />
        <SummaryRow label="Unit Kerja / Penyebab" value={data.unit_penyebab || '-'} />
        <SummaryRow label="Akibat / Dampak" value={readableValue(data.dampak_pasien)} />
        <div className="flex items-center gap-2">
          <span style={{ color: 'var(--text-secondary)' }}>Grading Risiko:</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
            style={gs ? { background: gs.bg, color: gs.fg } : { background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
            {data.grading_risiko || '-'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span style={{ color: 'var(--text-secondary)' }}>Status Investigasi:</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
            style={status === 'selesai'
              ? { background: '#dcfce7', color: '#166534' }
              : status === 'belum'
                ? { background: '#fef3c7', color: '#92400e' }
                : { background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
            {status === 'selesai' ? 'Selesai' : status === 'belum' ? 'Belum lengkap' : 'Tidak perlu'}
          </span>
        </div>
        <div className="col-span-2">
          <SummaryRow label="Judul / Deskripsi" value={data.kronologi_insiden || '-'} block />
        </div>
      </div>

      {!canEdit && (
        <div
          className="px-4 py-3 rounded-lg border text-sm"
          style={isVerified
            ? { background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }
            : { background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
        >
          {isVerified
            ? `Insiden ini sudah diverifikasi${data.verified_by_name ? ` oleh ${data.verified_by_name}` : ''}${data.verified_at ? ` pada ${new Date(data.verified_at).toLocaleString('id-ID')}` : ''}. Form investigasi terkunci sampai verifikasi dibatalkan.`
            : 'Mode lihat: form ini hanya dapat diubah oleh admin atau petugas yang membuat insiden.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 rounded-xl border space-y-4" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <fieldset disabled={!canEdit} className="space-y-4 disabled:opacity-75">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tanggal Investigasi">
              <input type="date" name="tanggal_investigasi" value={form.tanggal_investigasi} onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
            </Field>
            <Field label="Ketua Tim Investigasi Sederhana">
              <input type="text" name="ketua_tim" value={form.ketua_tim} onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
            </Field>
          </div>
          <Field label="Penyebab Langsung">
            <textarea name="penyebab_langsung" value={form.penyebab_langsung} onChange={handleChange} rows={2}
              className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
          </Field>
          <Field label="Akar Masalah (Why)">
            <textarea name="akar_masalah" value={form.akar_masalah} onChange={handleChange} rows={2}
              className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Rekomendasi">
              <textarea name="rekomendasi" value={form.rekomendasi} onChange={handleChange} rows={3}
                className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
            </Field>
            <Field label="Tindak Lanjut">
              <textarea name="tindak_lanjut_investigasi" value={form.tindak_lanjut_investigasi} onChange={handleChange} rows={3}
                className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
            </Field>
          </div>
          <Field label="Anggota Tim">
            <textarea name="anggota_tim" value={form.anggota_tim} onChange={handleChange} rows={3}
              placeholder="Satu nama per baris"
              className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />
          </Field>
        </fieldset>
        <div className="flex gap-3 pt-2">
          {canEdit && (
            <button type="submit" disabled={saving}
              className="text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50" style={{ background: '#2563eb' }}>
              {saving ? 'Menyimpan...' : 'Simpan Investigasi'}
            </button>
          )}
          <button type="button" onClick={() => navigate('/insiden')}
            className="px-6 py-2.5 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
            Kembali
          </button>
        </div>
      </form>
    </div>
  );
}

function SummaryRow({ label, value, block }: { label: string; value: string; block?: boolean }) {
  return (
    <div className={block ? 'space-y-0.5' : 'flex gap-1'}>
      <span style={{ color: 'var(--text-secondary)' }}>{label}:</span>
      <span className={block ? 'block whitespace-pre-wrap' : ''} style={{ color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</label>{children}</div>
  );
}
