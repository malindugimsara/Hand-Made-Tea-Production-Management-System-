import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  LayoutDashboard,
  Leaf,
  Package,
  Factory,
  Store,
  ClipboardList,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  AlertTriangle,
  Users,
  CheckCircle2,
  Loader2,
  Sparkles,
  Award,
} from 'lucide-react';
import api from '@/services/api';
import AIReportAnalyzer from '@/components/AIReportAnalyzer';
import { useChristmas } from '@/context/ChristmasContext';

const fmtKg = (val) => `${Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`;
const fmtNum = (val) => Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function AdminOverview() {
  const navigate = useNavigate();

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [yearReview, setYearReview] = useState(null);
  const { newYearMode } = useChristmas();

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, yrRes] = await Promise.all([
        api.get(`/api/admin/overview?month=${encodeURIComponent(selectedMonth)}`),
        api.get('/api/admin/year-in-review?year=2026').catch(() => null),
      ]);
      const data = await ovRes.json().catch(() => ({}));
      if (!ovRes.ok) {
        throw new Error(data.message || 'Failed to load executive overview.');
      }
      setOverview(data);
      if (yrRes && yrRes.ok) {
        const yrData = await yrRes.json().catch(() => null);
        setYearReview(yrData);
      }
    } catch (error) {
      console.error('Executive overview fetch error:', error);
      toast.error(error.message || 'Could not load overview data.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const hm = overview?.handmade || {};
  const pk = overview?.packing || {};
  const fac = overview?.factory || {};
  const ls = overview?.localSale || {};
  const mfg = overview?.manufacturer || {};
  const alerts = overview?.alerts || [];

  const aiSummaryPayload = overview
    ? {
        recordCount: 5,
        filters: { month: selectedMonth },
        totals: {
          handmadeMadeTeaKg: hm.madeTeaKg || 0,
          handmadeOutTurnPct: hm.outTurnPct || 0,
          packingBulkStockKg: pk.totalBulkStockKg || 0,
          packingDispatchedKg: pk.totalDispatchedKg || 0,
          factoryMadeTeaKg: fac.madeTeaKg || 0,
          factoryBalanceKg: fac.latestBalanceKg || 0,
          localSaleNetKg: ls.netSalesKg || 0,
          mfgEvaluatedLeafKg: mfg.totalEvaluatedKg || 0,
          mfgBestLeafPct: mfg.avgBestPct || 0,
        },
        alerts,
        topHandmadeTeas: hm.topTeas || [],
        topLocalSaleItems: ls.topItems || [],
        topPackingStocks: pk.topStocks || [],
      }
    : null;

  return (
    <div className="w-full space-y-6 font-sans animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF2] dark:bg-emerald-950/60 border border-[#8CC63F]/40 flex items-center justify-center shrink-0">
            <LayoutDashboard className="w-5 h-5 text-[#1B6A31] dark:text-green-400" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
              All-Sections Executive Overview
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Live snapshot across H/T Factory, Packing, Main Factory, Local Sale & Manufacturing.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {overview?.meta?.totalUsers !== undefined && (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-bold text-gray-700 dark:text-gray-300">
              <Users className="w-3.5 h-3.5 text-[#1B6A31] dark:text-green-400" />
              {overview.meta.totalUsers} Users
            </span>
          )}

          <div className="relative">
            <Calendar className="w-4 h-4 text-[#1B6A31] dark:text-green-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs sm:text-sm font-bold text-gray-800 dark:text-white outline-none focus:border-[#1B6A31]"
            />
          </div>

          <AIReportAnalyzer
            reportTitle={`All-Sections Executive Overview (${selectedMonth})`}
            sectionName="Admin Executive"
            reportData={aiSummaryPayload}
            disabled={loading || !overview}
            buttonLabel="AI Analyze All"
          />

          <button
            type="button"
            onClick={fetchOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-[#1B6A31] ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {loading && !overview ? (
        <div className="py-24 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-10 h-10 animate-spin text-[#1B6A31] dark:text-green-400 mb-3" />
          <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
            Loading all 5 factory sections...
          </p>
        </div>
      ) : (
        <>
          {/* 2026 Year in Review Card */}
          {yearReview && (
            <div
              className={`rounded-2xl p-5 border transition-all ${
                newYearMode
                  ? 'bg-gradient-to-r from-[#14532D] via-[#1B6A31] to-[#14532D] text-white border-[#EAB308]/80 shadow-lg xmas-gold-sparkle'
                  : 'bg-gradient-to-r from-[#F0FAF2] via-[#FEFCE8]/70 to-[#F0FAF2] dark:from-emerald-950/40 dark:via-zinc-900 dark:to-emerald-950/30 border-[#8CC63F]/50 dark:border-emerald-800/50'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl ${
                      newYearMode
                        ? 'bg-[#FACC15] text-[#14532D]'
                        : 'bg-[#1B6A31] text-[#FEF08A]'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm sm:text-base font-black ${
                          newYearMode ? 'text-[#FEF08A]' : 'text-[#14532D] dark:text-green-400'
                        }`}
                      >
                        2026 Year in Review
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          newYearMode
                            ? 'bg-[#FACC15] text-[#14532D]'
                            : 'bg-[#FEF9C3] dark:bg-yellow-900/40 text-[#854D0E] dark:text-yellow-300 border border-[#EAB308]/50'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" /> Annual Snapshot
                      </span>
                    </div>
                    <p
                      className={`text-[11px] font-medium ${
                        newYearMode ? 'text-emerald-100/90' : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      Cumulative 2026 production, dispatches & sales totals ahead of 2027.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  className={`p-3.5 rounded-xl border ${
                    newYearMode
                      ? 'bg-white/10 border-white/15'
                      : 'bg-white/85 dark:bg-zinc-900/70 border-emerald-200/70 dark:border-zinc-800'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${newYearMode ? 'text-emerald-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    Total Tea Produced (2026)
                  </p>
                  <p className={`text-lg sm:text-xl font-black mt-0.5 ${newYearMode ? 'text-white' : 'text-[#14532D] dark:text-green-400'}`}>
                    {fmtKg(yearReview.totalTeaProducedKg)}
                  </p>
                  <p className={`text-[11px] mt-1 ${newYearMode ? 'text-[#FEF08A]/90' : 'text-gray-500 dark:text-gray-400'}`}>
                    H/T: {fmtNum(yearReview.handmadeMadeTeaKg)} kg · Factory: {fmtNum(yearReview.factoryMadeTeaKg)} kg
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    newYearMode
                      ? 'bg-white/10 border-white/15'
                      : 'bg-white/85 dark:bg-zinc-900/70 border-emerald-200/70 dark:border-zinc-800'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${newYearMode ? 'text-emerald-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    Total Dispatched (2026)
                  </p>
                  <p className={`text-lg sm:text-xl font-black mt-0.5 ${newYearMode ? 'text-white' : 'text-[#14532D] dark:text-green-400'}`}>
                    {fmtKg(yearReview.totalDispatchedKg)}
                  </p>
                  <p className={`text-[11px] mt-1 ${newYearMode ? 'text-[#FEF08A]/90' : 'text-gray-500 dark:text-gray-400'}`}>
                    Factory: {fmtNum(yearReview.factoryDispatchedKg)} kg · Packing: {fmtNum(yearReview.packingTotalDispatchedKg)} kg
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    newYearMode
                      ? 'bg-white/10 border-white/15'
                      : 'bg-white/85 dark:bg-zinc-900/70 border-emerald-200/70 dark:border-zinc-800'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${newYearMode ? 'text-emerald-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    Local Sale Net Sales (2026)
                  </p>
                  <p className={`text-lg sm:text-xl font-black mt-0.5 ${newYearMode ? 'text-white' : 'text-[#14532D] dark:text-green-400'}`}>
                    {fmtKg(yearReview.localSaleNetKg)}
                  </p>
                  <p className={`text-[11px] mt-1 ${newYearMode ? 'text-[#FEF08A]/90' : 'text-gray-500 dark:text-gray-400'}`}>
                    Factory Local/Gratis: {fmtNum(yearReview.factoryLocalSaleKg)} kg
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    newYearMode
                      ? 'bg-white/10 border-white/15'
                      : 'bg-white/85 dark:bg-zinc-900/70 border-emerald-200/70 dark:border-zinc-800'
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${newYearMode ? 'text-emerald-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    H/T Sales Revenue (2026)
                  </p>
                  <p className={`text-lg sm:text-xl font-black mt-0.5 ${newYearMode ? 'text-[#FACC15]' : 'text-[#854D0E] dark:text-yellow-400'}`}>
                    LKR {fmtNum(yearReview.handmadeSalesLkr)}
                  </p>
                  <p className={`text-[11px] mt-1 ${newYearMode ? 'text-[#FEF08A]/90' : 'text-gray-500 dark:text-gray-400'}`}>
                    {yearReview.handmadeBatches} H/T batches · {yearReview.factoryActiveDays} Factory days
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cross-Section Alerts Strip */}
          {alerts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {alerts.map((alert, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <span className="font-black text-amber-800 dark:text-amber-300">
                      {alert.section}:{' '}
                    </span>
                    <span className="font-medium text-amber-900 dark:text-amber-200">
                      {alert.message}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#F0FAF2] dark:bg-emerald-950/30 border border-[#8CC63F]/40 text-xs sm:text-sm font-bold text-[#14532D] dark:text-green-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All sections operating normally for {selectedMonth} — no critical stock or yield alerts.
            </div>
          )}

          {/* 5 Section Executive Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
            {/* 1. H/T Factory */}
            <div className="p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 hover:border-[#1B6A31]/60 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400">
                    <Leaf className="w-4 h-4" /> H/T Factory
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-400 hover:text-[#1B6A31] cursor-pointer"
                    title="Open H/T Factory"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {fmtKg(hm.madeTeaKg)}
                </div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Made Tea Output ({hm.recordCount || 0} batches)
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200/70 dark:border-zinc-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Selected G/L</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(hm.selectedGLKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Out-Turn %</span>
                  <span className="font-bold text-[#1B6A31] dark:text-green-400">{fmtNum(hm.outTurnPct)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Sales (LKR)</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">Rs. {fmtNum(hm.salesLkr)}</span>
                </div>
              </div>
            </div>

            {/* 2. Packing Section */}
            <div className="p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 hover:border-teal-600/60 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    <Package className="w-4 h-4" /> Packing
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/packing')}
                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-400 hover:text-teal-600 cursor-pointer"
                    title="Open Packing Section"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {fmtKg(pk.totalBulkStockKg)}
                </div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Live Bulk Stock ({pk.teaProductCount || 0} grades)
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200/70 dark:border-zinc-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Month Dispatched</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(pk.totalDispatchedKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Pending Transfers</span>
                  <span className={`font-bold ${pk.pendingTransfers > 0 ? 'text-amber-600' : 'text-gray-800 dark:text-gray-200'}`}>
                    {pk.pendingTransfers || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Low Stock Items</span>
                  <span className={`font-bold ${(pk.lowTeaCount + pk.lowRawMaterialCount) > 0 ? 'text-amber-600' : 'text-gray-800 dark:text-gray-200'}`}>
                    {(pk.lowTeaCount || 0) + (pk.lowRawMaterialCount || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Main Factory */}
            <div className="p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 hover:border-lime-600/60 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-lime-700 dark:text-lime-400">
                    <Factory className="w-4 h-4" /> Main Factory
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/factory')}
                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-400 hover:text-lime-700 cursor-pointer"
                    title="Open Factory Section"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {fmtKg(fac.latestBalanceKg)}
                </div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Latest Factory Balance ({fac.logDays || 0} days)
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200/70 dark:border-zinc-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Green Leaf</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(fac.totalGLKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Made Tea</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(fac.madeTeaKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Dispatched</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(fac.dispatchedKg)}</span>
                </div>
              </div>
            </div>

            {/* 4. Local Sale */}
            <div className="p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 hover:border-amber-500/60 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    <Store className="w-4 h-4" /> Local Sale
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/localsale')}
                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-400 hover:text-amber-600 cursor-pointer"
                    title="Open Local Sale Section"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {fmtKg(ls.netSalesKg)}
                </div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Net Sales ({ls.activeDays || 0} active days)
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200/70 dark:border-zinc-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Total OUT</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(ls.totalOutKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Issues Deducted</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{fmtKg(ls.totalIssuesKg)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Top Item</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400 truncate max-w-[110px]">
                    {ls.topItems?.[0]?.name || '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* 5. Manufacturing */}
            <div className="p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 hover:border-emerald-600/60 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    <ClipboardList className="w-4 h-4" /> Manufacturing
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/manufacturer')}
                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-400 hover:text-emerald-600 cursor-pointer"
                    title="Open Manufacturing Section"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {fmtKg(mfg.totalEvaluatedKg)}
                </div>
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Evaluated Leaf ({mfg.evaluationsCount || 0} entries)
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-200/70 dark:border-zinc-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Best Leaf</span>
                  <span className="font-bold text-[#1B6A31] dark:text-green-400">{fmtNum(mfg.avgBestPct)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Below Best</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{fmtNum(mfg.avgBelowPct)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Poor Leaf</span>
                  <span className="font-bold text-red-600 dark:text-red-400">{fmtNum(mfg.avgPoorPct)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* H/T Factory Daily Production Chart */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white">
                    H/T Factory — Daily Selected G/L vs Made Tea
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Monthly production flow (kg)
                  </p>
                </div>
              </div>
              <div className="h-64 w-full">
                {hm.dailyChart?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hm.dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area
                        type="monotone"
                        dataKey="greenLeaf"
                        name="Selected G/L (kg)"
                        stroke="#1B6A31"
                        fill="#8CC63F"
                        fillOpacity={0.35}
                      />
                      <Area
                        type="monotone"
                        dataKey="madeTea"
                        name="Made Tea (kg)"
                        stroke="#EAB308"
                        fill="#FDE047"
                        fillOpacity={0.45}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-400">
                    No H/T Factory records for {selectedMonth}
                  </div>
                )}
              </div>
            </div>

            {/* Main Factory Made Tea vs Dispatch Chart */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white">
                    Main Factory — Made Tea vs Dispatched
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Daily output vs dispatch comparison (kg)
                  </p>
                </div>
              </div>
              <div className="h-64 w-full">
                {fac.dailyChart?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fac.dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="madeTea" name="Made Tea (kg)" fill="#1B6A31" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="dispatched" name="Dispatched (kg)" fill="#FACC15" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-400">
                    No Main Factory logs for {selectedMonth}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Breakdown Row: Packing Stocks + Manufacturing Quality + Top Items */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Packing Top Bulk Stocks */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 shadow-xs">
              <h3 className="text-sm font-black text-gray-900 dark:text-white mb-1">
                Packing — Top Bulk Tea Stock
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Current inventory levels (kg)</p>
              <div className="space-y-2.5">
                {pk.topStocks?.length > 0 ? (
                  pk.topStocks.map((item) => {
                    const max = pk.topStocks[0]?.stockKg || 1;
                    const pct = Math.min(100, Math.round((item.stockKg / max) * 100));
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-gray-700 dark:text-gray-200 truncate">{item.name}</span>
                          <span className="text-[#1B6A31] dark:text-green-400">{fmtKg(item.stockKg)}</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1B6A31] to-[#8CC63F]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-gray-400">No bulk tea stock available.</p>
                )}
              </div>
            </div>

            {/* Manufacturing Quality Breakdown */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-white mb-1">
                  Manufacturing — Leaf Quality Mix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Evaluated green leaf distribution for {selectedMonth}
                </p>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-[#1B6A31] dark:text-green-400">Best Leaf</span>
                      <span>{fmtNum(mfg.avgBestPct)}% ({fmtKg(mfg.bestKg)})</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-[#1B6A31] rounded-full" style={{ width: `${Math.min(100, mfg.avgBestPct || 0)}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-amber-600 dark:text-amber-400">Below Best</span>
                      <span>{fmtNum(mfg.avgBelowPct)}% ({fmtKg(mfg.belowBestKg)})</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-[#EAB308] rounded-full" style={{ width: `${Math.min(100, mfg.avgBelowPct || 0)}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-red-600 dark:text-red-400">Poor Leaf</span>
                      <span>{fmtNum(mfg.avgPoorPct)}% ({fmtKg(mfg.poorKg)})</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min(100, mfg.avgPoorPct || 0)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top H/T Teas & Top Local Sale Items */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-white mb-2">
                  Top H/T Tea Outputs
                </h3>
                {hm.topTeas?.length > 0 ? (
                  <div className="space-y-1.5">
                    {hm.topTeas.map((t) => (
                      <div key={t.name} className="flex justify-between text-xs py-1 border-b border-gray-100 dark:border-zinc-800 last:border-0">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{t.name}</span>
                        <span className="font-bold text-[#1B6A31] dark:text-green-400">{fmtKg(t.madeTeaKg)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No tea production entries yet.</p>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-zinc-800">
                <h3 className="text-sm font-black text-gray-900 dark:text-white mb-2">
                  Top Local Sale Items (Net)
                </h3>
                {ls.topItems?.length > 0 ? (
                  <div className="space-y-1.5">
                    {ls.topItems.map((i) => (
                      <div key={i.name} className="flex justify-between text-xs py-1 border-b border-gray-100 dark:border-zinc-800 last:border-0">
                        <span className="font-semibold text-gray-700 dark:text-gray-300 truncate max-w-[170px]">{i.name}</span>
                        <span className="font-bold text-amber-700 dark:text-amber-400">{fmtKg(i.netKg)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No local sale records for {selectedMonth}.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
