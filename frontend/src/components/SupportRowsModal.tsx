import { useState } from 'react';

const SUPPORT_IDS = ['awal','masuk','kurang_48_jam','lebih_48_jam','jml_keluar_hidup','jml_klr','lama_dirawat','hari_perawatan','pasien_dirawat','ttidur','jml_hari'];

const SUPPORT_LABELS: Record<string, string> = {
  awal: 'Pasien Awal',
  masuk: 'Pasien Masuk',
  kurang_48_jam: '< 48 Jam',
  lebih_48_jam: '> 48 Jam',
  jml_keluar_hidup: 'Keluar Hidup',
  jml_klr: 'Total Keluar',
  lama_dirawat: 'Lama Dirawat',
  hari_perawatan: 'Hari Perawatan',
  pasien_dirawat: 'Pasien Dirawat',
  ttidur: 'Tempat Tidur',
  jml_hari: 'Jumlah Hari',
};

const STORAGE_KEY = 'support_rows';

export function loadSupportRows(): string[][] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {}
  return [];
}

export function saveSupportRows(rows: string[][]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  window.dispatchEvent(new CustomEvent('support-rows-changed'));
}

interface Props {
  onClose: () => void;
}

export default function SupportRowsModal({ onClose }: Props) {
  const [assign, setAssign] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    loadSupportRows().forEach((row, ri) => row.forEach(id => { m[id] = ri + 1; }));
    return m;
  });
  const [maxRow, setMaxRow] = useState(() => Math.max(1, ...Object.values(assign)));

  const toggle = (id: string) => {
    setAssign(prev => {
      const next = { ...prev };
      if (next[id] != null) delete next[id];
      else next[id] = maxRow;
      return next;
    });
  };

  const setRow = (id: string, row: number) => {
    setAssign(prev => ({ ...prev, [id]: row }));
  };

  const addRow = () => setMaxRow(r => r + 1);

  const buildRows = (): string[][] => {
    const rows: string[][] = [];
    for (let i = 1; i <= maxRow; i++) {
      const items = Object.entries(assign)
        .filter(([, r]) => r === i)
        .map(([id]) => id)
        .sort((a, b) => SUPPORT_IDS.indexOf(a) - SUPPORT_IDS.indexOf(b));
      if (items.length) rows.push(items);
    }
    return rows;
  };

  const handleSave = () => {
    saveSupportRows(buildRows());
    onClose();
  };

  const inputStyle = { background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' } as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg p-6 rounded-xl border" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Data Pendukung</h2>
          <button onClick={onClose} className="text-lg" style={{ color: 'var(--text-secondary)' }}>✕</button>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
          Centang indikator yang tampil & pilih urutan barisnya.
        </p>

        <div className="space-y-1.5 max-h-[50vh] overflow-auto pr-1">
          {SUPPORT_IDS.map(id => {
            const label = SUPPORT_LABELS[id];
            if (!label) return null;
            const row = assign[id];
            return (
              <div key={id} className="flex items-center gap-2 px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--border-color)' }}>
                <input type="checkbox" checked={row != null} onChange={() => toggle(id)} />
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</span>
                <select
                  value={row ?? maxRow}
                  disabled={row == null}
                  onChange={(e) => setRow(id, Number(e.target.value))}
                  className="px-2 py-1 border rounded text-sm"
                  style={{ ...inputStyle, opacity: row == null ? 0.4 : 1 }}
                >
                  {Array.from({ length: maxRow }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>Baris {n}</option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button onClick={addRow} className="px-3 py-2 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
            + Tambah Baris
          </button>
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{maxRow} baris tersedia</span>
        </div>

        <div className="mt-4 flex gap-3">
          <button onClick={handleSave} className="btn btn-primary text-white px-6 py-2.5 rounded-lg text-sm font-medium">
            Simpan
          </button>
          <button onClick={onClose} className="px-6 py-2.5 border rounded-lg text-sm" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}