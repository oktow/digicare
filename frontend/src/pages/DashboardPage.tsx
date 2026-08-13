import { useState, useEffect, useCallback } from 'react';
import { dashboardAPI } from '../api/client';
import LegacyDashboard, { defaultPeriod, periodToRange, type SectionPeriod } from '../components/LegacyDashboard';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rsPeriod, setRsPeriod] = useState<SectionPeriod>(() => defaultPeriod('realtime'));
  const [komplainPeriod, setKomplainPeriod] = useState<SectionPeriod>(defaultPeriod);
  const [insidenPeriod, setInsidenPeriod] = useState<SectionPeriod>(defaultPeriod);

  const loadData = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      const rs = periodToRange(rsPeriod);
      params.tgl_awal = rs.tgl_awal;
      params.tgl_akhir = rs.tgl_akhir;
      const komplain = periodToRange(komplainPeriod);
      params.komplain_tgl_awal = komplain.tgl_awal;
      params.komplain_tgl_akhir = komplain.tgl_akhir;
      const insiden = periodToRange(insidenPeriod);
      params.insiden_tgl_awal = insiden.tgl_awal;
      params.insiden_tgl_akhir = insiden.tgl_akhir;
      const res = await dashboardAPI.get(params);
      setData(res.data);
    } catch {
      // silent
    }
    setLoading(false);
  }, [rsPeriod, komplainPeriod, insidenPeriod]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { const interval = setInterval(loadData, 30 * 60 * 1000); return () => clearInterval(interval); }, [loadData]);
  useEffect(() => { const handler = () => loadData(); window.addEventListener('dashboard-refresh', handler); return () => window.removeEventListener('dashboard-refresh', handler); }, [loadData]);

  return (
    <LegacyDashboard
      data={data}
      loading={loading}
      rsPeriod={rsPeriod}
      onRsPeriod={setRsPeriod}
      komplainPeriod={komplainPeriod}
      onKomplainPeriod={setKomplainPeriod}
      insidenPeriod={insidenPeriod}
      onInsidenPeriod={setInsidenPeriod}
    />
  );
}