import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { insidenAPI } from '../api/client';
import { useAuth } from '../api/AuthContext';

const inputStyle = { background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' } as const;

const RISK_MATRIX: Record<string, Record<string, string>> = {
  Sangat_Jarang: { Tidak_Ada: 'Biru', Cedera_Ringan: 'Biru', Cedera_Sedang: 'Hijau', Cedera_Berat: 'Kuning', Kematian: 'Merah' },
  Jarang: { Tidak_Ada: 'Biru', Cedera_Ringan: 'Biru', Cedera_Sedang: 'Hijau', Cedera_Berat: 'Kuning', Kematian: 'Merah' },
  Mungkin: { Tidak_Ada: 'Biru', Cedera_Ringan: 'Hijau', Cedera_Sedang: 'Kuning', Cedera_Berat: 'Merah', Kematian: 'Merah' },
  Sering: { Tidak_Ada: 'Hijau', Cedera_Ringan: 'Hijau', Cedera_Sedang: 'Kuning', Cedera_Berat: 'Merah', Kematian: 'Merah' },
  Sangat_Sering: { Tidak_Ada: 'Hijau', Cedera_Ringan: 'Hijau', Cedera_Sedang: 'Kuning', Cedera_Berat: 'Merah', Kematian: 'Merah' },
};

const GRADING_STYLE: Record<string, { bg: string; fg: string }> = {
  Biru: { bg: '#2563eb', fg: '#ffffff' },
  Hijau: { bg: '#22c55e', fg: '#ffffff' },
  Kuning: { bg: '#eab308', fg: '#000000' },
  Merah: { bg: '#ef4444', fg: '#ffffff' },
};

function computeGrading(dampak: string, probabilitas: string): string {
  if (!dampak || !probabilitas) return '';
  return RISK_MATRIX[probabilitas]?.[dampak] || '';
}

const JENIS_INSIDEN_OPTIONS: Record<string, string> = {
  KNC: 'KNC (Kejadian Nyaris Cedera) - Terjadi kesalahan, namun belum terpapar kepada pasien.',
  KTC: 'KTC (Kejadian Tidak Cedera) - Terjadi kesalahan & sudah terpapar kepada pasien namun tidak menimbulkan cedera.',
  KTD: 'KTD (Kejadian Tidak Diharapkan) - Terjadi kesalahan & sudah terpapar hingga pasien mengalami cedera berat seperti luka, cacat, penambahan masa rawat, dll.',
  Sentinel: 'Sentinel - Kejadian yang menyebabkan pasien meninggal.',
  KPCS: 'KPCS (Kejadian Potensial Cedera Serius/Signifikan) - Terdapat suatu keadaan yang berpotensi menimbulkan cedera/kematian pada pasien/petugas.',
};

const SPESIALISASI_OPTIONS = ['Penyakit_Dalam', 'Anak', 'Bedah', 'Obgyn', 'THT', 'Mata', 'Saraf', 'Anastesi', 'Kulit', 'Jantung', 'Paru', 'Jiwa'];

const INVESTIGATION_FIELDS = [
  'no_investigasi', 'penyebab_langsung', 'akar_masalah', 'rekomendasi',
  'tindak_lanjut_investigasi', 'ketua_tim', 'anggota_tim', 'tanggal_investigasi',
  'status_investigasi',
] as const;

export default function InsidenForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!id;
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<any>({
    nama_pasien: '', no_rm: '', unit_tempat_insiden: '', usia_pasien: '',
    penanggung_biaya: 'BPJS', jenis_kelamin: '', tgl_masuk_rs: '', tgl_kejadian: '',
    waktu_insiden: '', kronologi_insiden: '', jenis_insiden: '', spesialisasi: '', spesialisasi_lainnya: '',
    dampak_pasien: '', probabilitas: '', pelapor: 'Karyawan', pelapor_lainnya: '', tipe_pasien: 'Rawat_Inap', tipe_pasien_lainnya: '',
    tempat_insiden: '', unit_penyebab: '', tindak_lanjut_segera: '', tindak_lanjut_oleh: '',
    pernah_terjadi_sebelumnya: false, grading_risiko: '',
  });

  useEffect(() => {
    if (isEdit) {
      insidenAPI.get(Number(id)).then((res) => {
        const d = res.data;
        const spesialisasi = d.spesialisasi || '';
        const isLainnya = spesialisasi && !SPESIALISASI_OPTIONS.includes(spesialisasi);
        const pelapor = d.pelapor || '';
        const isPelaporLain = pelapor && !['Karyawan', 'Pasien', 'Keluarga', 'Pengunjung'].includes(pelapor);
        const tipePasien = d.tipe_pasien || '';
        const isTipeLain = tipePasien && !['Rawat_Inap', 'Rawat_Jalan', 'UGD'].includes(tipePasien);
        setForm({ ...d, tgl_masuk_rs: d.tgl_masuk_rs || '', tgl_kejadian: d.tgl_kejadian || '', spesialisasi: isLainnya ? 'Lainnya' : spesialisasi, spesialisasi_lainnya: isLainnya ? spesialisasi : '', pelapor: isPelaporLain ? 'Lainnya' : pelapor, pelapor_lainnya: isPelaporLain ? pelapor : '', tipe_pasien: isTipeLain ? 'Lainnya' : tipePasien, tipe_pasien_lainnya: isTipeLain ? tipePasien : '' });
      });
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = e.target;
    const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
    setForm({ ...form, [target.name]: value });
  };

  const grading = computeGrading(form.dampak_pasien, form.probabilitas) || form.grading_risiko || '';
  const gs = grading ? GRADING_STYLE[grading] : null;
  const canCreate = user?.role === 'admin' || user?.role === 'petugas';
  const canEditEntry = user?.role === 'admin' ||
    (user?.role === 'petugas' && form.created_by != null && Number(form.created_by) === user.id);
  const isVerified = isEdit && !!form.is_verified;
  const isReadOnly = isVerified || (isEdit ? !canEditEntry : !canCreate);
  const pageTitle = isEdit
    ? (isReadOnly ? (isVerified ? 'Lihat Insiden (Terverifikasi)' : 'Lihat Insiden') : 'Edit Insiden')
    : 'Tambah Insiden';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    setLoading(true);
    try {
      const payload: any = { ...form, grading_risiko: grading, tgl_masuk_rs: form.tgl_masuk_rs || null, tgl_kejadian: form.tgl_kejadian || null, waktu_insiden: form.waktu_insiden || null, spesialisasi: form.spesialisasi === 'Lainnya' ? form.spesialisasi_lainnya : form.spesialisasi, pelapor: form.pelapor === 'Lainnya' ? form.pelapor_lainnya : form.pelapor, tipe_pasien: form.tipe_pasien === 'Lainnya' ? form.tipe_pasien_lainnya : form.tipe_pasien };
      INVESTIGATION_FIELDS.forEach((key) => { delete payload[key]; });
      if (isEdit) await insidenAPI.update(Number(id), payload);
      else await insidenAPI.create(payload);
      navigate('/insiden');
    } catch { alert('Gagal menyimpan data'); }
    finally { setLoading(false); }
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
                : 'Anda tidak memiliki izin untuk menambah data insiden.'}
          </div>
        )}
        <fieldset disabled={isReadOnly} className="space-y-4 disabled:opacity-75">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nama Pasien*"><input type="text" name="nama_pasien" value={form.nama_pasien} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} required /></Field>
          <Field label="No RM"><input type="text" name="no_rm" value={form.no_rm} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Usia"><select name="usia_pasien" value={form.usia_pasien} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="">Pilih</option><option value="kurang_1_bulan">&lt; 1 Bulan</option><option value="lebih_1_bulan">&gt; 1 Bulan</option><option value="lebih_1_tahun">&gt; 1 Tahun</option></select></Field>
          <Field label="JK"><select name="jenis_kelamin" value={form.jenis_kelamin} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="">Pilih</option><option value="Laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select></Field>
          <Field label="Penanggung Biaya"><select name="penanggung_biaya" value={form.penanggung_biaya} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="BPJS">BPJS</option><option value="Jamkesda">Jamkesda</option><option value="Umum">Umum/Pribadi</option><option value="Asuransi_Swasta">Asuransi Swasta</option></select></Field>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Tgl Masuk RS"><input type="date" name="tgl_masuk_rs" value={form.tgl_masuk_rs} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
          <Field label="Tgl Kejadian"><input type="date" name="tgl_kejadian" value={form.tgl_kejadian} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
          <Field label="Waktu Insiden"><input type="time" name="waktu_insiden" value={form.waktu_insiden || ''} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
        </div>
        <Field label="Unit/Tempat Insiden"><input type="text" name="unit_tempat_insiden" value={form.unit_tempat_insiden} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
        <Field label="Jenis Insiden*"><select name="jenis_insiden" value={form.jenis_insiden} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} required><option value="">Pilih</option><option value="KNC">KNC</option><option value="KTC">KTC</option><option value="KTD">KTD</option><option value="Sentinel">Sentinel</option><option value="KPCS">KPCS</option></select>
          {form.jenis_insiden && <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>{JENIS_INSIDEN_OPTIONS[form.jenis_insiden]}</p>}
        </Field>
        <Field label="Insiden terjadi pada pasien (sesuai kasus penyakit/spesialisasi)*"><select name="spesialisasi" value={form.spesialisasi} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} required><option value="">Pilih</option><option value="Penyakit_Dalam">Penyakit Dalam dan Subspesialisasinya</option><option value="Anak">Anak dan Subspesialisasinya</option><option value="Bedah">Bedah dan Subspesialisasinya</option><option value="Obgyn">Obgyn dan Subspesialisasinya</option><option value="THT">THT dan Subspesialisasinya</option><option value="Mata">Mata dan Subspesialisasinya</option><option value="Saraf">Saraf dan Subspesialisasinya</option><option value="Anastesi">Anastesi dan Subspesialisasinya</option><option value="Kulit">Kulit &amp; Kelamin dan Subspesialisasinya</option><option value="Jantung">Jantung dan Subspesialisasinya</option><option value="Paru">Paru dan Subspesialisasinya</option><option value="Jiwa">Jiwa dan Subspesialisasinya</option><option value="Lainnya">Yang lain:</option></select>
          {form.spesialisasi === 'Lainnya' && <input type="text" name="spesialisasi_lainnya" value={form.spesialisasi_lainnya || ''} onChange={handleChange} placeholder="Tulis spesialisasi lain..." className="mt-2 w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />}
        </Field>
        <Field label="Kronologi Insiden"><textarea name="kronologi_insiden" value={form.kronologi_insiden} onChange={handleChange} rows={3} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Dampak"><select name="dampak_pasien" value={form.dampak_pasien} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="">Pilih</option><option value="Tidak_Ada">Tidak Ada Cedera</option><option value="Cedera_Ringan">Cedera Ringan</option><option value="Cedera_Sedang">Cedera Sedang</option><option value="Cedera_Berat">Cedera Berat</option><option value="Kematian">Kematian</option></select></Field>
          <Field label="Probabilitas"><select name="probabilitas" value={form.probabilitas} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="">Pilih</option><option value="Sangat_Jarang">Sangat Jarang (&gt; 5 th/kali)</option><option value="Jarang">Jarang (&gt; 2-5 th/kali)</option><option value="Mungkin">Mungkin (1-2 th/kali)</option><option value="Sering">Sering (beberapa kali/th)</option><option value="Sangat_Sering">Sangat Sering (tiap minggu/bulan)</option></select></Field>
        </div>
        <Field label="Grading Risiko (otomatis)">
          <div className="w-full rounded-lg text-center font-bold text-sm py-3 border transition-all"
            style={gs ? { background: gs.bg, color: gs.fg } : { background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)' }}>
            {grading || '- Belum Dihitung'}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Pelapor">
            <select name="pelapor" value={form.pelapor} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="Karyawan">Karyawan</option><option value="Pasien">Pasien</option><option value="Keluarga">Keluarga</option><option value="Pengunjung">Pengunjung</option><option value="Lainnya">Lainnya</option></select>
            {form.pelapor === 'Lainnya' && <input type="text" name="pelapor_lainnya" value={form.pelapor_lainnya || ''} onChange={handleChange} placeholder="Tulis pelapor lain..." className="mt-2 w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />}
          </Field>
          <Field label="Tipe Pasien">
            <select name="tipe_pasien" value={form.tipe_pasien} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle}><option value="Rawat_Inap">Rawat Inap</option><option value="Rawat_Jalan">Rawat Jalan</option><option value="UGD">UGD</option><option value="Lainnya">Lainnya</option></select>
            {form.tipe_pasien === 'Lainnya' && <input type="text" name="tipe_pasien_lainnya" value={form.tipe_pasien_lainnya || ''} onChange={handleChange} placeholder="Tulis tipe pasien lain..." className="mt-2 w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} />}
          </Field>
        </div>
        <Field label="Tindak Lanjut Segera"><textarea name="tindak_lanjut_segera" value={form.tindak_lanjut_segera} onChange={handleChange} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" style={inputStyle} /></Field>
        <Field label="Pernah Terjadi?">
          <div className="flex gap-4 mt-2">
            <label className="flex items-center gap-1 text-sm" style={{ color: 'var(--text-primary)' }}><input type="radio" name="pernah_terjadi_sebelumnya" checked={form.pernah_terjadi_sebelumnya === true} onChange={() => setForm({...form, pernah_terjadi_sebelumnya: true})} className="mr-1" /> Ya</label>
            <label className="flex items-center gap-1 text-sm" style={{ color: 'var(--text-primary)' }}><input type="radio" name="pernah_terjadi_sebelumnya" checked={form.pernah_terjadi_sebelumnya === false} onChange={() => setForm({...form, pernah_terjadi_sebelumnya: false})} className="mr-1" /> Tidak</label>
          </div>
        </Field>
        </fieldset>
        <div className="flex gap-3 pt-4">
          {!isReadOnly && (
            <button type="submit" disabled={loading} className="text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50" style={{ background: '#2563eb' }}>{loading ? 'Menyimpan...' : 'Simpan'}</button>
          )}
          <button type="button" onClick={() => navigate('/insiden')} className="px-6 py-2.5 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{isReadOnly ? 'Kembali' : 'Batal'}</button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</label>{children}</div>
  );
}
