import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { komplainAPI } from '../api/client';
import { useAuth } from '../api/AuthContext';

const KATEGORI_OPTIONS = [
  { value: 'Kematian', label: 'Kematian', grading: 'Merah' },
  { value: 'Polisi', label: 'Polisi', grading: 'Merah' },
  { value: 'Pengadilan', label: 'Pengadilan', grading: 'Merah' },
  { value: 'Kerugian_Materiil', label: 'Kerugian Materiil', grading: 'Merah' },
  { value: 'Mengancam_Sistem', label: 'Mengancam Sistem', grading: 'Merah' },
  { value: 'Pemberitaan_Media', label: 'Pemberitaan Media', grading: 'Kuning' },
  { value: 'Potensi_Kerugian_Immateriil', label: 'Potensi Kerugian Immateriil', grading: 'Kuning' },
  { value: 'Tanpa_Kerugian', label: 'Tidak Menimbulkan Kerugian Materiil & Immateriil', grading: 'Hijau' },
];

const GRADING_STYLE: Record<string, { bg: string; fg: string }> = {
  Hijau: { bg: '#22c55e', fg: '#ffffff' },
  Kuning: { bg: '#eab308', fg: '#000000' },
  Merah: { bg: '#ef4444', fg: '#ffffff' },
};

export default function KomplainForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!id;
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<any>({
    tanggal_diterima: '', nama: '', alamat: '', instalasi: 'IRJ',
    unit_ruang: '', komplain: '', perihal_telaah: '', sarana_komplain: 'Langsung',
    grading: 'Hijau', tindak_lanjut: '', tanggal_diselesaikan: '',
    status_waktu: '', bukti_tindak_lanjut: '', nama_petugas: '',
    kategori_komplain: '',
  });

  useEffect(() => {
    if (isEdit) {
      komplainAPI.get(Number(id)).then((res) => {
        const d = res.data;
        setForm({
          ...d,
          tanggal_diterima: d.tanggal_diterima || '',
          tanggal_diselesaikan: d.tanggal_diselesaikan || '',
        });
      });
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const grading = KATEGORI_OPTIONS.find(k => k.value === form.kategori_komplain)?.grading || form.grading || '';
  const gs = grading ? GRADING_STYLE[grading] : null;
  const canCreate = user?.role === 'admin' || user?.role === 'petugas';
  const canEditEntry = user?.role === 'admin' ||
    (user?.role === 'petugas' && form.created_by != null && Number(form.created_by) === user.id);
  const isVerified = isEdit && !!form.is_verified;
  const isReadOnly = isVerified || (isEdit ? !canEditEntry : !canCreate);
  const pageTitle = isEdit
    ? (isReadOnly ? (isVerified ? 'Lihat Komplain (Terverifikasi)' : 'Lihat Komplain') : 'Edit Komplain')
    : 'Tambah Komplain';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    setLoading(true);
    try {
      const payload = { ...form };
      payload.grading = grading;
      payload.tanggal_diterima = payload.tanggal_diterima || null;
      payload.tanggal_diselesaikan = payload.tanggal_diselesaikan || null;
      if (isEdit) {
        await komplainAPI.update(Number(id), payload);
      } else {
        await komplainAPI.create(payload);
      }
      navigate('/komplain');
    } catch {
      alert('Gagal menyimpan data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>{pageTitle}</h1>
      <form onSubmit={handleSubmit} className="p-6 rounded-xl border space-y-4" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        {isReadOnly && (
          <div
            className="px-4 py-3 rounded-lg border text-sm"
            style={isVerified
              ? { background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }
              : { background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
          >
            {isVerified
              ? `Data ini sudah diverifikasi${form.verified_by_name ? ` oleh ${form.verified_by_name}` : ''}${form.verified_at ? ` pada ${new Date(form.verified_at).toLocaleString('id-ID')}` : ''}. Batalkan verifikasi untuk mengubah.`
              : isEdit
                ? 'Mode lihat: data ini hanya dapat diubah oleh admin atau petugas yang membuatnya.'
                : 'Anda tidak memiliki izin untuk menambah data komplain.'}
          </div>
        )}
        <fieldset disabled={isReadOnly} className="space-y-4 disabled:opacity-75">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Tanggal Diterima"><input type="date" name="tanggal_diterima" value={form.tanggal_diterima} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
          <FormField label="Instalasi"><select name="instalasi" value={form.instalasi} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}><option value="IRJ">IRJ</option><option value="Ranap">Ranap</option><option value="IGD">IGD</option><option value="Penunjang">Penunjang</option><option value="Manajemen">Manajemen</option></select></FormField>
        </div>
        <FormField label="Nama Pasien"><input type="text" name="nama" value={form.nama} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        <FormField label="Alamat"><input type="text" name="alamat" value={form.alamat} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Unit/Ruang"><input type="text" name="unit_ruang" value={form.unit_ruang} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
          <FormField label="Sarana Komplain"><select name="sarana_komplain" value={form.sarana_komplain} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}><option value="Langsung">Langsung</option><option value="Hallo Murjani">Hallo Murjani</option><option value="Kotak Saran">Kotak Saran</option><option value="Unit Handling Komplain">Unit Handling Komplain</option></select></FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Kategori / Dampak Komplain"><select name="kategori_komplain" value={form.kategori_komplain} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}><option value="">Pilih</option>{KATEGORI_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></FormField>
          <FormField label="Nama Petugas"><input type="text" name="nama_petugas" value={form.nama_petugas} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        </div>
        <FormField label="Grading Komplain (otomatis)">
          <div className="w-full rounded-lg text-center font-bold text-sm py-3 transition-all"
            style={gs ? { background: gs.bg, color: gs.fg, border: '1px solid ' + gs.bg } : { background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)' }}>
            {grading ? `${grading.toUpperCase()} (${grading === 'Hijau' ? 'Ringan' : grading === 'Kuning' ? 'Sedang' : 'Sangat Berat'})` : '- Belum Dihitung'}
          </div>
        </FormField>
        <FormField label="Isi Komplain"><textarea name="komplain" value={form.komplain} onChange={handleChange} rows={3} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        <FormField label="Perihal/Telaah"><textarea name="perihal_telaah" value={form.perihal_telaah} onChange={handleChange} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        <FormField label="Tindak Lanjut"><textarea name="tindak_lanjut" value={form.tindak_lanjut} onChange={handleChange} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Tanggal Diselesaikan"><input type="date" name="tanggal_diselesaikan" value={form.tanggal_diselesaikan} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} /></FormField>
          <FormField label="Status Waktu"><select name="status_waktu" value={form.status_waktu} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}><option value="">Pilih</option><option value="&lt;60 Menit">&lt; 60 Menit</option><option value="&gt;60 Menit">&gt; 60 Menit</option></select></FormField>
        </div>
        </fieldset>
        <div className="flex gap-3 pt-4">
          {!isReadOnly && (
            <button type="submit" disabled={loading} className="text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50" style={{ background: '#2563eb' }}>{loading ? 'Menyimpan...' : 'Simpan'}</button>
          )}
          <button type="button" onClick={() => navigate('/komplain')} className="px-6 py-2.5 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{isReadOnly ? 'Kembali' : 'Batal'}</button>
        </div>
      </form>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</label>
      {children}
    </div>
  );
}
