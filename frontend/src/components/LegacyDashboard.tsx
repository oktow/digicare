import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DashboardStats } from '../types';
import { loadSupportRows } from './SupportRowsModal';
import { useTheme } from '../contexts/ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LabelList
} from 'recharts';

const PIE_COLORS_GRADING = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#dc2626'];
const PIE_COLORS_WAKTU = ['#22c55e', '#3b82f6', '#eab308', '#ef4444'];
const PIE_COLORS_DAMPAK = ['#22c55e', '#3b82f6', '#f97316', '#ef4444', '#dc2626'];

const COLOR_BY_GRADING: Record<string, string> = { 'Hijau': '#22c55e', 'Kuning': '#eab308', 'Merah': '#ef4444' };
const COLOR_BY_GRADING_INSIDEN: Record<string, string> = { 'Biru': '#3b82f6', 'Hijau': '#22c55e', 'Kuning': '#eab308', 'Merah': '#ef4444' };
const COLOR_BY_DAMPAK: Record<string, string> = {
  'Kematian': '#dc2626', 'Cedera Berat': '#ef4444', 'Cedera Sedang': '#f97316',
  'Cedera Ringan': '#eab308', 'Tidak Ada': '#22c55e',
};
const COLOR_BY_STATUS: Record<string, string> = { '<60 Menit': '#22c55e', '>60 Menit': '#ef4444', 'Unknown': '#6b7280' };

const pieFill = (map: Record<string, string>, fallback: string[]) => (entry: { name?: string }, i: number) =>
  (entry.name && map[entry.name]) || fallback[i % fallback.length];

const labelStyle = { fontSize: 8, fill: 'var(--text-secondary)' };

type PieDatum = { name: string; value: number };

function PieLegend({ data, color, onClick, height = 110 }: {
  data: PieDatum[];
  color: (entry: PieDatum, i: number) => string;
  onClick?: (entry: any) => void;
  height?: number;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <div className="flex items-center gap-1" style={{ height }}>
      <div style={{ width: '52%', height: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="85%" onClick={onClick}>
              {data.map((e, i) => <Cell key={i} fill={color(e, i)} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
        {data.map((e, i) => (
          <div key={i} className="flex items-center gap-1 min-w-0" style={{ fontSize: 8, lineHeight: 1.2 }}>
            <span className="shrink-0 rounded-sm" style={{ width: 6, height: 6, background: color(e, i) }} />
            <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{e.name}</span>
            <span className="ml-0.5 font-semibold shrink-0" style={{ color: isDark ? '#fff' : 'var(--text-primary)' }}>{e.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const BULAN_INDONESIA = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function formatDateIndonesia(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getDate()} ${BULAN_INDONESIA[d.getMonth()]} ${d.getFullYear()}`;
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export type PeriodMode = 'realtime' | 'bulan' | 'tahun' | 'range';

export interface SectionPeriod {
  mode: PeriodMode;
  bulan: number;
  tahun: number;
  rangeAwal: string;
  rangeAkhir: string;
}

const YEARS = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);

export function defaultPeriod(mode: PeriodMode = 'tahun'): SectionPeriod {
  const now = new Date();
  const t = todayString();
  return { mode, bulan: now.getMonth() + 1, tahun: now.getFullYear(), rangeAwal: t, rangeAkhir: t };
}

export function periodToRange(p: SectionPeriod): { tgl_awal: string; tgl_akhir: string } {
  const t = todayString();
  switch (p.mode) {
    case 'realtime': return { tgl_awal: t, tgl_akhir: t };
    case 'bulan': {
      const lastDay = new Date(p.tahun, p.bulan, 0).getDate();
      return { tgl_awal: `${p.tahun}-${pad2(p.bulan)}-01`, tgl_akhir: `${p.tahun}-${pad2(p.bulan)}-${pad2(lastDay)}` };
    }
    case 'tahun': return { tgl_awal: `${p.tahun}-01-01`, tgl_akhir: `${p.tahun}-12-31` };
    case 'range': return { tgl_awal: p.rangeAwal || t, tgl_akhir: p.rangeAkhir || t };
  }
}

export function periodLabel(p: SectionPeriod): string {
  switch (p.mode) {
    case 'realtime': return `Realtime · ${formatDateIndonesia(todayString())}`;
    case 'bulan': return `${BULAN_INDONESIA[p.bulan - 1]} ${p.tahun}`;
    case 'tahun': return `Tahun ${p.tahun}`;
    case 'range':
      if (p.rangeAwal && p.rangeAkhir) {
        return p.rangeAwal === p.rangeAkhir
          ? formatDateIndonesia(p.rangeAwal)
          : `${formatDateIndonesia(p.rangeAwal)} – ${formatDateIndonesia(p.rangeAkhir)}`;
      }
      return 'Range';
  }
}

function monthRange(monthName: string, year: number): { tgl_awal: string; tgl_akhir: string } | null {
  const m = BULAN_INDONESIA.indexOf(monthName);
  if (m < 0) return null;
  const lastDay = new Date(year, m + 1, 0).getDate();
  return { tgl_awal: `${year}-${pad2(m + 1)}-01`, tgl_akhir: `${year}-${pad2(m + 1)}-${pad2(lastDay)}` };
}

const INDICATORS: Record<string, { label: string; suffix: string; gradClass: string }> = {
  bor_simrs: { label: 'BOR', suffix: '%', gradClass: 'grad-bor' },
  avlos: { label: 'AVLOS', suffix: ' hr', gradClass: 'grad-avlos' },
  toi: { label: 'TOI', suffix: ' hr', gradClass: 'grad-toi' },
  bto: { label: 'BTO', suffix: '', gradClass: 'grad-bto' },
  ndr: { label: 'NDR', suffix: '‰', gradClass: 'grad-ndr' },
  gdr: { label: 'GDR', suffix: '‰', gradClass: 'grad-gdr' },
  awal: { label: 'Pasien Awal', suffix: '', gradClass: 'grad-blue' },
  masuk: { label: 'Pasien Masuk', suffix: '', gradClass: 'grad-blue' },
  kurang_48_jam: { label: '< 48 Jam', suffix: '', gradClass: 'grad-amber' },
  lebih_48_jam: { label: '> 48 Jam', suffix: '', gradClass: 'grad-red' },
  jml_keluar_hidup: { label: 'Keluar Hidup', suffix: '', gradClass: 'grad-green' },
  jml_klr: { label: 'Total Keluar', suffix: '', gradClass: 'grad-purple' },
  lama_dirawat: { label: 'Lama Dirawat', suffix: ' hr', gradClass: 'grad-purple' },
  hari_perawatan: { label: 'Hari Perawatan', suffix: '', gradClass: 'grad-blue' },
  pasien_dirawat: { label: 'Pasien Dirawat', suffix: '', gradClass: 'grad-green' },
  ttidur: { label: 'Tempat Tidur', suffix: '', gradClass: 'grad-amber' },
  jml_hari: { label: 'Jumlah Hari', suffix: '', gradClass: 'grad-purple' },
};

function IndicatorCard({ id, val }: { id: string; val: number | undefined | null }) {
  const { theme } = useTheme();
  const info = INDICATORS[id];
  if (!info) return null;
  const isDark = theme === 'dark';
  return (
    <div className={`p-2 rounded-xl text-center ${isDark ? info.gradClass : ''}`}
      style={isDark ? { color: '#fff', borderColor: 'rgba(255,255,255,0.12)' } : { background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
      <p className="text-[10px] font-medium leading-tight" style={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>{info.label}</p>
      <p className="text-sm font-bold leading-tight mt-0.5" style={{ color: isDark ? '#fff' : 'var(--brand)' }}>
        {val != null ? `${val}${info.suffix}` : '—'}
      </p>
    </div>
  );
}

export default function LegacyDashboard({
  data, loading, rsPeriod, onRsPeriod,
  komplainPeriod, onKomplainPeriod, insidenPeriod, onInsidenPeriod,
}: {
  data: DashboardStats | null;
  loading: boolean;
  rsPeriod: SectionPeriod;
  onRsPeriod: (p: SectionPeriod) => void;
  komplainPeriod: SectionPeriod;
  onKomplainPeriod: (p: SectionPeriod) => void;
  insidenPeriod: SectionPeriod;
  onInsidenPeriod: (p: SectionPeriod) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const [supportRows, setSupportRows] = useState<string[][]>(loadSupportRows);

  const goTo = (path: string, params: Record<string, string>) => {
    const sp = new URLSearchParams(params);
    navigate(`${path}?${sp.toString()}`);
  };

  const clickKomplain = (name: string, extra?: Record<string, string>) => {
    if (!name || name === 'Unknown') return;
    goTo('/komplain', { ...periodToRange(komplainPeriod), ...(extra || {}) });
  };

  const openKomplainGrading = (name: string) => clickKomplain(name, { grading: name });
  const openKomplainSarana = (name: string) => clickKomplain(name, { sarana: name });
  const openKomplainInstalasi = (name: string) => clickKomplain(name, { instalasi: name });
  const openKomplainStatus = (name: string) => clickKomplain(name, { status_waktu: name });
  const openKomplainBulan = (name: string) => {
    const r = monthRange(name, komplainPeriod.tahun);
    if (r) goTo('/komplain', r);
  };

  const openInsidenGrading = (name: string) => goTo('/insiden', { ...periodToRange(insidenPeriod), grading_risiko: name });
  const openInsidenJenis = (name: string) => goTo('/insiden', { ...periodToRange(insidenPeriod), jenis_insiden: name });
  const openInsidenDampak = (name: string) => goTo('/insiden', { ...periodToRange(insidenPeriod), dampak_pasien: name.replace(/ /g, '_') });
  const openInsidenProb = (name: string) => goTo('/insiden', { ...periodToRange(insidenPeriod), probabilitas: name.replace(/ /g, '_') });
  const openInsidenBulan = (name: string) => {
    const r = monthRange(name, insidenPeriod.tahun);
    if (r) goTo('/insiden', r);
  };

  const onBarClick = (handler: (name: string) => void) => (entry: any) => {
    if (entry && (entry.value === 0 || entry.value === undefined)) return;
    handler(entry?.name ?? entry?.payload?.name ?? '');
  };

  const clickIfValue = (handler: (name: string) => void) => (entry: any) => {
    const name = entry?.name ?? entry?.payload?.name ?? '';
    if (!name || entry?.value === 0) return;
    handler(name);
  };

  useEffect(() => {
    const h = () => setSupportRows(loadSupportRows());
    window.addEventListener('support-rows-changed', h);
    return () => window.removeEventListener('support-rows-changed', h);
  }, []);

  if (loading) return <div className="text-center py-10" style={{ color: 'var(--text-secondary)' }}>Memuat data...</div>;
  if (!data) return <div className="text-center py-10 text-red-500">Gagal memuat dashboard</div>;

  return (
    <div className="space-y-3">
      {/* Indicator cards */}
      <div className={`p-3 rounded-xl ${isDark ? '' : 'navy-card'}`} style={isDark ? { background: 'var(--bg-card)', border: '1px solid var(--border-color)' } : undefined}>
        <p className="text-xs font-semibold mb-2 text-center" style={{ color: 'var(--text-secondary)' }}>Indikator RS</p>
        <div className="flex gap-3 items-start">
          <div className="flex-1 grid grid-cols-6 gap-2">
            {(['bor_simrs','avlos','toi','bto','ndr','gdr'] as const).map(id => (
              <IndicatorCard key={id} id={id} val={(data as any)[id] as number | undefined | null} />
            ))}
          </div>
          <PeriodDropdown period={rsPeriod} onPeriod={onRsPeriod} />
        </div>
      </div>

      {/* Data pendukung rows */}
      {supportRows.length > 0 && (
        <div className={`p-3 rounded-xl ${isDark ? '' : 'navy-card'}`} style={isDark ? { background: 'var(--bg-card)', border: '1px solid var(--border-color)' } : undefined}>
          <p className="text-xs font-semibold mb-2 text-center" style={{ color: 'var(--text-secondary)' }}>Data Pendukung</p>
          <div className="flex flex-col gap-2">
            {supportRows.map((row, ri) => (
              <div key={ri} className={`grid gap-2 ${row.length === 3 ? 'grid-cols-3' : row.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {row.map(id => (
                  <IndicatorCard key={id} id={id} val={(data as any)[id] as number | undefined | null} />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOR per Ruangan Hari Ini */}
      <div className={`p-3 rounded-xl ${isDark ? '' : 'navy-card'}`} style={isDark ? { background: 'var(--bg-card)', border: '1px solid var(--border-color)' } : undefined}>
        <p className="text-xs font-semibold mb-2 text-center" style={{ color: 'var(--text-secondary)' }}>BOR Per Ruangan Hari Ini</p>
        <div className="grid grid-cols-5 gap-2">
          {(data.bor_per_ruangan ?? []).map(r => (
            <div key={r.id_ruangan} className={`p-2 rounded-xl text-center ${isDark ? 'grad-blue' : ''}`}
              style={isDark ? { color: '#fff', borderColor: 'rgba(255,255,255,0.12)' } : { background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
              <p className="text-[10px] font-medium leading-tight truncate" style={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>{r.nama}</p>
              <p className="text-sm font-bold leading-tight mt-0.5" style={{ color: isDark ? '#fff' : 'var(--brand)' }}>
                {r.pasien > 0 ? `${r.bor}%` : '—'}
              </p>
              <p className="text-[8px] leading-tight mt-0.5" style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'var(--text-secondary)' }}>
                {r.pasien}/{r.tt} TT
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Komplain + Insiden */}
      <div className="flex gap-3">
        <KISection title="Komplain" total={data.total_komplain} color="blue" period={komplainPeriod} onPeriod={onKomplainPeriod}>
          <ChartsRow>
            <MiniChart label="Per Bulan" clickable>
              <ResponsiveContainer width="100%" height={120}><BarChart data={data.komplain_per_bulan} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} width={20} /><Tooltip /><Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} onClick={onBarClick(openKomplainBulan)}><LabelList dataKey="value" position="top" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
            <MiniChart label="Grading" clickable>
              <PieLegend data={data.komplain_per_grading} color={pieFill(COLOR_BY_GRADING, PIE_COLORS_GRADING)} onClick={clickIfValue(openKomplainGrading)} height={120} />
            </MiniChart>
          </ChartsRow>
          <ChartsRow>
            <MiniChart label="Waktu Tunggu" clickable>
              <PieLegend data={data.status_waktu_distribusi} color={pieFill(COLOR_BY_STATUS, PIE_COLORS_WAKTU)} onClick={clickIfValue(openKomplainStatus)} height={100} />
            </MiniChart>
            <MiniChart label="Sarana" clickable>
              <ResponsiveContainer width="100%" height={100}><BarChart data={data.komplain_per_sarana} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} width={20} /><Tooltip /><Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} onClick={onBarClick(openKomplainSarana)}><LabelList dataKey="value" position="top" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
          </ChartsRow>
          <ChartsRow>
            <MiniChart label="Unit" clickable>
              <ResponsiveContainer width="100%" height={100}><BarChart data={data.komplain_per_instalasi} layout="vertical" margin={{ top: 4, right: 24, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis dataKey="name" type="category" width={50} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><Tooltip /><Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} onClick={onBarClick(openKomplainInstalasi)}><LabelList dataKey="value" position="right" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
            <div className="flex-1" />
          </ChartsRow>
        </KISection>
        <KISection title="Insiden" total={data.total_insiden} color="red" period={insidenPeriod} onPeriod={onInsidenPeriod}>
          <ChartsRow>
            <MiniChart label="Jenis Insiden" clickable>
              <ResponsiveContainer width="100%" height={120}><BarChart data={data.insiden_per_jenis} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} width={20} /><Tooltip /><Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} onClick={onBarClick(openInsidenJenis)}><LabelList dataKey="value" position="top" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
            <MiniChart label="Dampak Pasien" clickable>
              <PieLegend data={data.insiden_per_dampak} color={pieFill(COLOR_BY_DAMPAK, PIE_COLORS_DAMPAK)} onClick={clickIfValue(openInsidenDampak)} height={120} />
            </MiniChart>
          </ChartsRow>
          <ChartsRow>
            <MiniChart label="Prob. Risiko" clickable>
              <ResponsiveContainer width="100%" height={100}><BarChart data={data.insiden_per_probabilitas} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} width={20} /><Tooltip /><Bar dataKey="value" fill="#f97316" radius={[4, 4, 0, 0]} onClick={onBarClick(openInsidenProb)}><LabelList dataKey="value" position="top" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
            <MiniChart label="Per Bulan" clickable>
              <ResponsiveContainer width="100%" height={100}><BarChart data={data.insiden_per_bulan} margin={{ top: 14, right: 4, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" /><XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} width={20} /><Tooltip /><Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} onClick={onBarClick(openInsidenBulan)}><LabelList dataKey="value" position="top" {...labelStyle} /></Bar></BarChart></ResponsiveContainer>
            </MiniChart>
          </ChartsRow>
          <ChartsRow>
            <MiniChart label="Grading" clickable>
              <PieLegend data={data.insiden_per_grading} color={pieFill(COLOR_BY_GRADING_INSIDEN, PIE_COLORS_GRADING)} onClick={clickIfValue(openInsidenGrading)} height={100} />
            </MiniChart>
            <div className="flex-1" />
          </ChartsRow>
        </KISection>
      </div>
    </div>
  );
}

function KISection({ title, total, color, period, onPeriod, children }: {
  title: string; total: number; color?: string;
  period: SectionPeriod; onPeriod: (p: SectionPeriod) => void;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gradClass = color === 'red' ? 'grad-red' : 'grad-blue';
  return (
    <div className={`flex-1 rounded-xl p-3 ${isDark ? '' : 'navy-card'}`} style={isDark ? { background: 'var(--bg-card)', border: '1px solid var(--border-color)' } : undefined}>
      <div className="flex justify-end mb-2">
        <PeriodDropdown period={period} onPeriod={onPeriod} />
      </div>
      <div className="mb-3">
        <div className={`p-2 rounded-xl text-center ${isDark ? gradClass : ''}`}
          style={isDark ? { color: '#fff', borderColor: 'rgba(255,255,255,0.12)' } : { background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
          <p className="text-[10px] font-medium leading-tight" style={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>{title}</p>
          <p className="text-sm font-bold leading-tight mt-0.5" style={{ color: isDark ? '#fff' : color === 'red' ? '#ef4444' : 'var(--brand)' }}>{total}</p>
          <p className="text-[9px] leading-tight mt-0.5" style={{ color: isDark ? 'rgba(255,255,255,0.6)' : 'var(--text-secondary)' }}>{periodLabel(period)}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {children}
      </div>
    </div>
  );
}

function ChartsRow({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}

function MiniChart({ label, children, clickable }: { label: string; children: React.ReactNode; clickable?: boolean }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <div className={`flex-1 p-1 rounded-lg ${isDark ? '' : 'navy-card'}`} style={{ background: isDark ? 'var(--bg-card)' : undefined, border: isDark ? '1px solid var(--border-color)' : undefined }}>
      <p className="text-[10px] font-semibold mb-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
        {label}
        {clickable && <span className="text-[8px] normal-case font-normal" style={{ fontSize: 8 }}>🖱 klik segmen</span>}
      </p>
      {children}
    </div>
  );
}

const PERIOD_MODES: { key: PeriodMode; label: string }[] = [
  { key: 'realtime', label: 'Realtime' },
  { key: 'bulan', label: 'Per Bulan' },
  { key: 'tahun', label: 'Per Tahun' },
  { key: 'range', label: 'Range' },
];

function PeriodDropdown({ period, onPeriod }: { period: SectionPeriod; onPeriod: (p: SectionPeriod) => void }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<SectionPeriod>) => onPeriod({ ...period, ...patch });
  const setClose = (patch: Partial<SectionPeriod>) => {
    onPeriod({ ...period, ...patch });
    setOpen(false);
  };
  const selectMode = (mode: PeriodMode) => {
    if (mode === 'bulan' || mode === 'range') {
      set({ mode });
    } else {
      setClose({ mode });
    }
  };
  const setRange = (patch: Partial<SectionPeriod>) => {
    const next = { ...period, ...patch };
    onPeriod(next);
    if (next.rangeAwal && next.rangeAkhir) setOpen(false);
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-medium"
        style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: isDark ? 'var(--bg-card)' : 'var(--bg-primary)' }}>
        {periodLabel(period)} <span className="text-[8px]">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-1 z-50 w-[230px] p-2 rounded-lg border shadow-lg"
          style={{ background: isDark ? 'var(--bg-card)' : 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
          <div className="grid grid-cols-2 gap-1 mb-2">
            {PERIOD_MODES.map(m => (
              <button key={m.key} onClick={() => selectMode(m.key)}
                className="px-1.5 py-1 rounded text-[10px] font-medium border"
                style={{
                  background: period.mode === m.key ? 'var(--brand)' : 'var(--bg-primary)',
                  color: period.mode === m.key ? '#fff' : 'var(--text-secondary)',
                  borderColor: period.mode === m.key ? 'var(--brand)' : 'var(--border-color)',
                }}>
                {m.label}
              </button>
            ))}
          </div>
          {(period.mode === 'bulan' || period.mode === 'tahun') && (
            <div className="mb-2">
              <YearSelect year={period.tahun} onChange={(y) => period.mode === 'bulan' ? set({ tahun: y }) : setClose({ tahun: y })} />
            </div>
          )}
          {period.mode === 'bulan' && (
            <div className="grid grid-cols-4 gap-1">
              {BULAN_INDONESIA.map((m, i) => (
                <button key={m} onClick={() => setClose({ bulan: i + 1 })}
                  className="py-0.5 rounded text-[10px] border"
                  style={{
                    background: period.bulan === i + 1 ? 'var(--brand)' : 'var(--bg-primary)',
                    color: period.bulan === i + 1 ? '#fff' : 'var(--text-secondary)',
                    borderColor: 'var(--border-color)',
                  }}>
                  {m}
                </button>
              ))}
            </div>
          )}
          {period.mode === 'range' && (
            <div className="space-y-1.5">
              <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Dari</p>
              <input type="date" value={period.rangeAwal} onChange={(e) => setRange({ rangeAwal: e.target.value })}
                className="w-full px-1.5 py-1 border rounded text-[10px]" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
              <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Sampai</p>
              <input type="date" value={period.rangeAkhir} onChange={(e) => setRange({ rangeAkhir: e.target.value })}
                className="w-full px-1.5 py-1 border rounded text-[10px]" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function YearSelect({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <select value={year} onChange={(e) => onChange(Number(e.target.value))}
      className="w-full px-1.5 py-1 border rounded text-[10px]"
      style={{ background: isDark ? 'var(--bg-primary)' : undefined, borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
    </select>
  );
}