import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LogOut,
  Code2,
  Wrench,
  Receipt,
  LayoutDashboard,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Server,
  Clock,
  Zap,
  ArrowRight,
  Activity,
  FileWarning,
  CheckCircle2,
  Trees,
  Loader2,
  RefreshCw,
  HardDrive,
  Users,
  ShieldCheck,
  Sun,
  Moon,
  LayoutGrid,
  Leaf,
  Package,
  Factory,
  Store,
  ClipboardList,
  Settings,
  DatabaseBackup,
  CalendarClock,
  CalendarRange,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import DefaultThemeSelector, {
  clearAuthPreservingPrefs,
  resolveInitialDarkMode,
} from '@/components/DefaultThemeSelector';
import { useTokenExpiryLogout } from '@/hooks/useTokenExpiry';
import { useChristmas } from '@/context/ChristmasContext';
import {
  FairyLightsStrip,
  SantaHatBadge,
  SidebarChristmasAccent,
  SnowToggleButton,
} from '@/components/christmas/ChristmasEffects';
import NewYear2027Splash from '@/components/NewYear2027Splash';
import api from '@/services/api';

import SystemUpdates from './SystemUpdates';
import SystemInvoice from './SystemInvoice';
import MissingRecords from './MissingRecords';
import SystemBackup from './SystemBackup';
import ActivityLogs from './ActivityLogs';
import LoftLeafDateFix from './LoftLeafDateFix';

const SECTION_LINKS = [
  { id: 'handmade', name: 'H/T Factory Section', path: '/dashboard', icon: Leaf },
  { id: 'packing', name: 'Packing Section', path: '/packing', icon: Package },
  { id: 'factory', name: 'Factory Section', path: '/factory', icon: Factory },
  { id: 'localSale', name: 'Local Sale Section', path: '/localsale', icon: Store },
  { id: 'manufacturer', name: 'Manufacturing Section', path: '/manufacturer', icon: ClipboardList },
  { id: 'admin', name: 'Admin Overview', path: '/admin/overview', icon: Settings },
  { id: 'developer', name: 'Developer Section', path: '/developer-section', icon: Code2 },
];

const ACTION_BADGE_MAP = {
  CREATE: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50',
  UPDATE: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50',
  DELETE: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50',
  LOGIN: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50',
  LOGOUT: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-slate-300 dark:border-zinc-700',
};

const UPDATE_TYPE_BADGES = {
  'Bug Fix': 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
  'New Feature': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  'System Optimization': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  Maintenance: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-slate-300',
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-LK', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function DeveloperSection() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [showNyPreview, setShowNyPreview] = useState(false);
  const { seasonalTheme, isSeasonalActive, isUpdatingTheme, setSeasonalThemeGlobal } = useChristmas();

  const currentUsername = localStorage.getItem('username') || 'Developer';

  const [isDark, setIsDark] = useState(() => resolveInitialDarkMode());

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })
      );
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // Telemetry state
  const [telemetryLoading, setTelemetryLoading] = useState(true);
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [telemetry, setTelemetry] = useState({
    apiOnline: true,
    latencyMs: null,
    totalUsers: 0,
    backups: [],
    backupRunning: false,
    storagePath: '',
    recentLogs: [],
    totalActivityLogs: 0,
    updatesThisMonth: [],
    totalInvoices: 0,
    totalAuditLogs: 0,
  });

  // Auto logout when JWT expires (preserving theme preferences)
  useTokenExpiryLogout();

  // Restrict access to Developer only
  useEffect(() => {
    const currentRole = localStorage.getItem('userRole') || localStorage.getItem('role');
    if (currentRole !== 'Developer') {
      toast.error('Access Denied. Restricted to Developers only.');
      navigate('/');
    }
  }, [navigate]);

  const fetchTelemetry = useCallback(async () => {
    setTelemetryLoading(true);
    const t0 = performance.now();
    const monthStr = getCurrentMonth();

    try {
      const results = await Promise.allSettled([
        api.get('/api/users').then((r) => (r.ok ? r.json() : null)),
        api.get('/api/backup/list').then((r) => (r.ok ? r.json() : null)),
        api.get('/api/activity-logs?limit=6&page=1').then((r) => (r.ok ? r.json() : null)),
        api.get(`/api/system-updates?month=${monthStr}`).then((r) => (r.ok ? r.json() : null)),
        api.get('/api/system-invoices').then((r) => (r.ok ? r.json() : null)),
        api.get('/api/system-audit/logs').then((r) => (r.ok ? r.json() : null)),
      ]);

      const latencyMs = Math.max(1, Math.round(performance.now() - t0));
      const [usersRes, backupRes, activityRes, updatesRes, invoicesRes, auditRes] = results.map((r) =>
        r.status === 'fulfilled' ? r.value : null
      );

      const anySuccess = [usersRes, backupRes, activityRes, updatesRes, invoicesRes, auditRes].some(Boolean);
      const usersArr = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];

      setTelemetry({
        apiOnline: anySuccess,
        latencyMs,
        totalUsers: usersArr.length,
        backups: backupRes?.backups || [],
        backupRunning: Boolean(backupRes?.isRunning),
        storagePath: backupRes?.storagePath || '',
        recentLogs: activityRes?.data || [],
        totalActivityLogs: activityRes?.pagination?.total ?? (activityRes?.data?.length || 0),
        updatesThisMonth: updatesRes?.data || [],
        totalInvoices: (invoicesRes?.data || []).length,
        totalAuditLogs: (auditRes?.data || []).length,
      });
    } catch {
      setTelemetry((prev) => ({ ...prev, apiOnline: false }));
    } finally {
      setTelemetryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') {
      fetchTelemetry();
    }
  }, [activeTab, fetchTelemetry]);

  const handleQuickBackup = async () => {
    if (triggeringBackup || telemetry.backupRunning) return;
    setTriggeringBackup(true);
    const toastId = toast.loading('Running native database backup...');
    try {
      const res = await api.post('/api/backup/trigger');
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Backup saved: ${data.filename || 'Completed'}`, { id: toastId });
        await fetchTelemetry();
      } else {
        toast.error(data.message || 'Backup failed.', { id: toastId });
      }
    } catch {
      toast.error('Server unreachable while triggering backup.', { id: toastId });
    } finally {
      setTriggeringBackup(false);
    }
  };

  const handleLogout = () => {
    clearAuthPreservingPrefs();
    navigate('/', { replace: true });
  };

  const tabs = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'updates', label: 'System Updates', icon: Wrench },
    { id: 'invoice', label: 'Generate Invoice', icon: Receipt },
    { id: 'audit', label: 'Data Audit (Missing)', icon: FileWarning },
    { id: 'date-fix', label: 'Loft Leaf Date Fix', icon: CalendarRange },
    { id: 'activity', label: 'Activity Logs', icon: Activity },
    { id: 'backup', label: 'System Backup', icon: Server },
  ];

  const latestBackup = telemetry.backups[0] || null;
  const bugFixCount = telemetry.updatesThisMonth.filter((u) => u.type === 'Bug Fix').length;
  const featureCount = telemetry.updatesThisMonth.filter((u) => u.type === 'New Feature').length;

  return (
    <div className="min-h-screen bg-[#F4F7F5] dark:bg-zinc-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      {/* --- Top Navbar --- */}
      <div className="sticky top-0 z-40 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border-b border-gray-200/80 dark:border-zinc-800 shadow-sm">
        <FairyLightsStrip count={20} />
        <div className="max-w-[1550px] mx-auto px-4 sm:px-6 py-3 flex justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`relative flex items-center gap-2.5 p-1.5 pr-3 rounded-2xl transition-all ${
                isSeasonalActive
                  ? 'bg-white/90 dark:bg-zinc-800/90 border border-[#EAB308]/60 xmas-gold-sparkle'
                  : 'bg-[#F4F7F5] dark:bg-zinc-800/60 border border-gray-200/70 dark:border-zinc-700/60'
              }`}
            >
              <SidebarChristmasAccent />
              <div className="relative shrink-0">
                <SantaHatBadge className="-top-2 left-1 w-5 h-5" />
                <img src="/logo.png" alt="Athukorala Group" className="w-8 h-8 object-contain" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black tracking-tight leading-none text-[#1B6A31] dark:text-green-400">
                  Developer Console
                </h2>
                <p className="text-[11px] text-[#4A9E46] dark:text-green-500 font-semibold mt-0.5">
                  Athukorala Group · UMS
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Switch Section Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-zinc-800/70 hover:bg-gray-100 dark:hover:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all focus:outline-none">
                <LayoutGrid size={16} className="text-[#1B6A31] dark:text-green-400" />
                <span className="hidden md:inline text-xs font-bold text-gray-700 dark:text-gray-200">
                  Switch Section
                </span>
                <ChevronDown size={14} className="text-gray-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-gray-100 dark:border-zinc-800 shadow-xl p-2 mt-2 z-[70]"
                align="end"
              >
                <DropdownMenuLabel className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 px-2">
                  System Sections
                </DropdownMenuLabel>
                {SECTION_LINKS.map((sec) => (
                  <DropdownMenuItem
                    key={sec.id}
                    onClick={() => {
                      if (sec.id !== 'developer') navigate(sec.path);
                    }}
                    className={`cursor-pointer rounded-xl py-2.5 mb-0.5 font-medium flex items-center text-sm ${
                      sec.id === 'developer'
                        ? 'bg-[#8CC63F]/15 text-[#1B6A31] dark:bg-green-500/10 dark:text-green-400 pointer-events-none font-bold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <sec.icon className="mr-2.5 h-4 w-4" /> {sec.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* 1-Click Global Seasonal Mode Selector (Normal / Christmas / New Year 2027) */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700">
              {[
                { id: 'normal', label: 'Normal', activeCls: 'bg-white dark:bg-zinc-700 text-slate-800 dark:text-white shadow-xs' },
                { id: 'christmas', label: '🎄 Xmas', activeCls: 'bg-[#14532D] text-[#FEF08A] shadow-xs' },
                { id: 'new_year_2027', label: '✨ 2027', activeCls: 'bg-gradient-to-r from-[#14532D] to-[#1B6A31] text-[#FACC15] border border-[#EAB308]/60 shadow-xs' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isUpdatingTheme}
                  onClick={() => setSeasonalThemeGlobal(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-60 ${
                    seasonalTheme === opt.id
                      ? opt.activeCls
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                  title={`Switch global theme to ${opt.label}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <SnowToggleButton compact />

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              title="Toggle Dark Mode"
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors text-gray-600 dark:text-gray-300"
            >
              {isDark ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            {/* User Profile Dropdown (Default Theme + Logout) */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-zinc-700 focus:outline-none group cursor-pointer">
                <div className="w-8 h-8 rounded-xl bg-[#8CC63F]/20 text-[#1B6A31] dark:text-green-400 font-black text-xs flex items-center justify-center border border-[#8CC63F]/30 group-hover:scale-105 transition-transform">
                  {currentUsername.charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-gray-800 dark:text-gray-200">{currentUsername}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Developer</p>
                </div>
                <ChevronDown size={14} className="text-gray-400 hidden md:block" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-56 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-gray-100 dark:border-zinc-800 shadow-xl p-2 mt-2 z-[70]"
                align="end"
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-3 px-2 py-2.5 text-left text-sm">
                    <div className="h-9 w-9 rounded-xl bg-[#8CC63F]/20 text-[#1B6A31] dark:text-green-400 font-black flex items-center justify-center">
                      {currentUsername.charAt(0).toUpperCase()}
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-bold text-gray-900 dark:text-gray-100">{currentUsername}</span>
                      <span className="truncate text-[10px] font-bold tracking-wider uppercase text-gray-500 dark:text-gray-400 mt-0.5">
                        Developer
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-gray-100 dark:bg-zinc-800 my-1" />

                <DefaultThemeSelector onThemeApplied={setIsDark} />

                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl py-2.5 font-medium flex items-center mt-1"
                >
                  <LogOut className="mr-3 h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* --- Main Shell --- */}
      <div className="max-w-[1550px] mx-auto p-4 md:p-6 flex flex-col md:flex-row gap-6 w-full">
        {/* Left Sidebar Tabs */}
        <aside className="w-full md:w-60 flex-shrink-0 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 md:w-full flex items-center justify-between px-3.5 py-3 rounded-2xl font-bold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#14532D] to-[#1B6A31] text-white shadow-md shadow-emerald-900/20 border border-[#1B6A31]'
                    : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-slate-400 hover:bg-emerald-50/60 dark:hover:bg-zinc-800 border border-gray-200/80 dark:border-zinc-800 hover:text-[#1B6A31] dark:hover:text-green-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={17} className={isActive ? 'text-[#FACC15]' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm whitespace-nowrap">{tab.label}</span>
                </div>
                {isActive && <ChevronRight size={15} className="hidden md:block opacity-80" />}
              </button>
            );
          })}

          <div className="hidden md:block mt-4 p-4 bg-gradient-to-br from-emerald-50 to-lime-50/70 dark:from-zinc-900 dark:to-zinc-800/80 border border-emerald-200/70 dark:border-zinc-800 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <Sparkles size={16} className="text-[#EAB308]" />
              <h4 className="font-bold text-[#14532D] dark:text-green-400 text-xs uppercase tracking-wider">
                Developer Zone
              </h4>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Monitor live telemetry, verify section data completeness, audit activity logs, and manage native MongoDB backups.
            </p>
          </div>
        </aside>

        {/* Right Content Container */}
        <main className="flex-1 w-full bg-white dark:bg-zinc-900 rounded-[2rem] shadow-sm border border-gray-200/80 dark:border-zinc-800 overflow-hidden min-h-[640px]">
          {activeTab === 'overview' && (
            <div className="h-full w-full p-5 sm:p-8 space-y-6 animate-in fade-in duration-300">
              {/* Overview Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                    Developer Operations Dashboard
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    Real-time system health, backup posture, user activity & maintenance controls.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      telemetry.apiOnline
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        telemetry.apiOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                      }`}
                    />
                    {telemetry.apiOnline ? 'API Online' : 'Offline'}
                    {telemetry.latencyMs !== null && (
                      <span className="opacity-75">· {telemetry.latencyMs} ms</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={fetchTelemetry}
                    disabled={telemetryLoading}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={telemetryLoading ? 'animate-spin' : ''} />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Top 4 Live KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* 1. System Health & Clock */}
                <div className="bg-gradient-to-br from-[#14532D] via-[#1B6A31] to-[#166534] rounded-2xl p-5 text-white shadow-md shadow-emerald-950/15 relative overflow-hidden">
                  <div className="absolute -right-3 -bottom-3 opacity-10">
                    <CheckCircle2 size={88} />
                  </div>
                  <div className="flex items-start justify-between relative z-10">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/90">
                        System & Clock (LK)
                      </p>
                      <h3 className="text-2xl font-black mt-1">{clockText}</h3>
                    </div>
                    <div className="p-2.5 bg-white/15 rounded-xl">
                      <Clock size={20} className="text-[#FACC15]" />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs font-semibold text-emerald-100 relative z-10">
                    <span className="flex items-center gap-1.5">
                      <Users size={13} /> {telemetry.totalUsers} Registered Users
                    </span>
                    <span className="text-[#FACC15] font-bold">GMT+5:30</span>
                  </div>
                </div>

                {/* 2. Database Backups */}
                <button
                  type="button"
                  onClick={() => setActiveTab('backup')}
                  className="text-left bg-white dark:bg-zinc-800/70 rounded-2xl p-5 border border-gray-200 dark:border-zinc-700/70 shadow-sm hover:border-[#1B6A31] dark:hover:border-green-500 transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Native Backups
                      </p>
                      <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                        {telemetryLoading ? '...' : telemetry.backups.length}
                      </h3>
                    </div>
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 text-[#1B6A31] dark:text-green-400 rounded-xl group-hover:scale-105 transition-transform">
                      <HardDrive size={20} />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-700/60 text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {latestBackup
                      ? `Latest: ${latestBackup.sizeFormatted} · ${formatDateTime(latestBackup.createdAt)}`
                      : 'No local backups found yet'}
                  </div>
                </button>

                {/* 3. Activity Audit Trail */}
                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className="text-left bg-white dark:bg-zinc-800/70 rounded-2xl p-5 border border-gray-200 dark:border-zinc-700/70 shadow-sm hover:border-[#1B6A31] dark:hover:border-green-500 transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Tracked Events
                      </p>
                      <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                        {telemetryLoading ? '...' : telemetry.totalActivityLogs.toLocaleString()}
                      </h3>
                    </div>
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl group-hover:scale-105 transition-transform">
                      <Activity size={20} />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-700/60 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Global mutation & login trail</span>
                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform text-[#1B6A31]" />
                  </div>
                </button>

                {/* 4. Updates, Invoices & Data Audits */}
                <button
                  type="button"
                  onClick={() => setActiveTab('updates')}
                  className="text-left bg-white dark:bg-zinc-800/70 rounded-2xl p-5 border border-gray-200 dark:border-zinc-700/70 shadow-sm hover:border-[#1B6A31] dark:hover:border-green-500 transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        This Month Updates
                      </p>
                      <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                        {telemetryLoading ? '...' : telemetry.updatesThisMonth.length}
                      </h3>
                    </div>
                    <div className="p-2.5 bg-lime-50 dark:bg-lime-900/30 text-[#4A9E46] dark:text-lime-400 rounded-xl group-hover:scale-105 transition-transform">
                      <Wrench size={20} />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-700/60 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>
                      {featureCount} features · {bugFixCount} fixes
                    </span>
                    <span>
                      {telemetry.totalAuditLogs} audits · {telemetry.totalInvoices} inv
                    </span>
                  </div>
                </button>
              </div>

              {/* Seasonal Mode Switcher Card (Normal / Christmas / New Year 2027) */}
              <div
                className={`rounded-2xl p-5 border transition-all duration-300 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  isSeasonalActive
                    ? 'bg-gradient-to-r from-[#14532D] via-[#1B6A31] to-[#14532D] text-white border-[#EAB308]/70 shadow-md'
                    : 'bg-gray-50/70 dark:bg-zinc-800/60 border-gray-200 dark:border-zinc-700/70'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={`p-3 rounded-xl shrink-0 ${
                      isSeasonalActive
                        ? 'bg-[#FACC15] text-[#14532D]'
                        : 'bg-emerald-100/80 dark:bg-emerald-900/30 text-[#1B6A31] dark:text-green-400'
                    }`}
                  >
                    {seasonalTheme === 'christmas' ? <Trees size={22} /> : <Sparkles size={22} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`text-base font-black ${isSeasonalActive ? 'text-white' : 'text-slate-800 dark:text-white'}`}>
                        Global Seasonal Mode Switcher
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isSeasonalActive
                            ? 'bg-[#FACC15] text-[#14532D]'
                            : 'bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {seasonalTheme === 'new_year_2027'
                          ? 'New Year 2027 Active'
                          : seasonalTheme === 'christmas'
                          ? 'Christmas Active'
                          : 'Normal Mode'}
                      </span>
                    </div>
                    <p className={`text-xs font-medium mt-0.5 ${isSeasonalActive ? 'text-[#FEF9C3]/90' : 'text-slate-500 dark:text-slate-400'}`}>
                      Switch globally in 1 click between Normal operations, Christmas Mode, and New Year 2027 Golden Sparkles & Greetings.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNyPreview(true)}
                      className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        isSeasonalActive
                          ? 'bg-white/15 hover:bg-white/25 text-[#FEF08A] border-white/25'
                          : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-[#1B6A31] dark:text-green-400 border-emerald-200 dark:border-emerald-800/50'
                      }`}
                    >
                      <Sparkles size={12} /> Preview 2027 Welcome Screen (10s)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 shrink-0">
                  {[
                    { id: 'normal', title: 'Normal', sub: 'Standard UI' },
                    { id: 'christmas', title: '🎄 Christmas', sub: 'Snow & Lights' },
                    { id: 'new_year_2027', title: '✨ New Year 2027', sub: 'Gold Sparkles' },
                  ].map((mode) => {
                    const selected = seasonalTheme === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        disabled={isUpdatingTheme}
                        onClick={() => setSeasonalThemeGlobal(mode.id)}
                        className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                          selected
                            ? 'bg-[#FACC15] text-[#14532D] border-[#FEF08A] shadow-sm'
                            : isSeasonalActive
                            ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                            : 'bg-white dark:bg-zinc-900 hover:bg-emerald-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-slate-200 border-gray-200 dark:border-zinc-700'
                        }`}
                      >
                        <div className="text-xs font-black whitespace-nowrap">{mode.title}</div>
                        <div className={`text-[10px] font-semibold ${selected ? 'text-[#14532D]/80' : 'opacity-75'}`}>
                          {mode.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Middle Grid: Recent Activity + Quick Maintenance Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Activity Feed */}
                <div className="lg:col-span-7 bg-white dark:bg-zinc-800/60 rounded-2xl border border-gray-200 dark:border-zinc-700/70 p-5 shadow-sm flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                      <Activity size={18} className="text-[#1B6A31] dark:text-green-400" />
                      Recent User Activity
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('activity')}
                      className="text-xs font-bold text-[#1B6A31] dark:text-green-400 hover:underline flex items-center gap-1"
                    >
                      View All <ArrowRight size={13} />
                    </button>
                  </div>

                  {telemetryLoading ? (
                    <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-400 gap-2">
                      <Loader2 size={16} className="animate-spin" /> Loading live activity...
                    </div>
                  ) : telemetry.recentLogs.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-400">
                      No recent activity logs recorded.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-zinc-700/60">
                      {telemetry.recentLogs.map((log, idx) => (
                        <div key={log._id || idx} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black border ${
                                ACTION_BADGE_MAP[log.action] || ACTION_BADGE_MAP.LOGOUT
                              }`}
                            >
                              {log.action || 'EVENT'}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                {log.username || 'System'}{' '}
                                <span className="font-medium text-slate-500 dark:text-slate-400">
                                  · {log.module || log.endpoint || 'Action'}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {log.section || 'Core'}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Maintenance & Actions */}
                <div className="lg:col-span-5 bg-white dark:bg-zinc-800/60 rounded-2xl border border-gray-200 dark:border-zinc-700/70 p-5 shadow-sm">
                  <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                    <Zap size={18} className="text-[#EAB308]" />
                    Quick Developer Actions
                  </h3>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleQuickBackup}
                      disabled={triggeringBackup || telemetry.backupRunning}
                      className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:opacity-95 text-white rounded-xl shadow-sm transition-all disabled:opacity-60"
                    >
                      <div className="flex items-center gap-3 font-bold text-sm">
                        <div className="p-2 bg-white/15 rounded-lg">
                          {triggeringBackup ? (
                            <Loader2 size={16} className="animate-spin text-[#FACC15]" />
                          ) : (
                            <DatabaseBackup size={16} className="text-[#FACC15]" />
                          )}
                        </div>
                        {triggeringBackup ? 'Creating Database Backup...' : 'Run Instant Database Backup'}
                      </div>
                      <ArrowRight size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('date-fix')}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-zinc-900/60 hover:bg-emerald-50/70 dark:hover:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 transition-all group"
                    >
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                        <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 rounded-lg">
                          <CalendarRange size={16} />
                        </div>
                        Fix Loft Leaf Record Date
                      </div>
                      <ArrowRight size={16} className="text-slate-400 group-hover:text-[#1B6A31] group-hover:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('audit')}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-zinc-900/60 hover:bg-emerald-50/70 dark:hover:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 transition-all group"
                    >
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg">
                          <FileWarning size={16} />
                        </div>
                        Run Section Missing Data Audit
                      </div>
                      <ArrowRight size={16} className="text-slate-400 group-hover:text-[#1B6A31] group-hover:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('updates')}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-zinc-900/60 hover:bg-emerald-50/70 dark:hover:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 transition-all group"
                    >
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-[#1B6A31] dark:text-green-400 rounded-lg">
                          <Wrench size={16} />
                        </div>
                        Log System Update / Bug Fix
                      </div>
                      <ArrowRight size={16} className="text-slate-400 group-hover:text-[#1B6A31] group-hover:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('invoice')}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-zinc-900/60 hover:bg-emerald-50/70 dark:hover:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 transition-all group"
                    >
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                        <div className="p-2 bg-lime-100 dark:bg-lime-900/30 text-[#4A9E46] dark:text-lime-400 rounded-lg">
                          <Receipt size={16} />
                        </div>
                        Generate Developer Invoice
                      </div>
                      <ArrowRight size={16} className="text-slate-400 group-hover:text-[#1B6A31] group-hover:translate-x-0.5 transition-all" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('/admin/overview')}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-zinc-900/60 hover:bg-emerald-50/70 dark:hover:bg-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-700 transition-all group"
                    >
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                        <div className="p-2 bg-slate-200/80 dark:bg-zinc-700 text-slate-700 dark:text-slate-200 rounded-lg">
                          <LayoutDashboard size={16} />
                        </div>
                        Open Executive Sections Overview
                      </div>
                      <ArrowRight size={16} className="text-slate-400 group-hover:text-[#1B6A31] group-hover:translate-x-0.5 transition-all" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Grid: Recent System Updates + Architecture & Scheduled Jobs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Latest System Updates */}
                <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-gray-200 dark:border-zinc-700/70 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                      <Wrench size={18} className="text-[#1B6A31] dark:text-green-400" />
                      Recent System Updates ({getCurrentMonth()})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('updates')}
                      className="text-xs font-bold text-[#1B6A31] dark:text-green-400 hover:underline"
                    >
                      Manage →
                    </button>
                  </div>

                  {telemetry.updatesThisMonth.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      No system updates logged for {getCurrentMonth()} yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {telemetry.updatesThisMonth.slice(0, 4).map((upd, i) => (
                        <div
                          key={upd._id || i}
                          className="p-3 rounded-xl bg-gray-50 dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-700/60 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                              {upd.title}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {upd.section || 'General'} · {upd.completeDate || upd.assignDate}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              UPDATE_TYPE_BADGES[upd.type] || UPDATE_TYPE_BADGES.Maintenance
                            }`}
                          >
                            {upd.type}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* System Stack & Scheduled Cron Jobs */}
                <div className="bg-white dark:bg-zinc-800/60 rounded-2xl border border-gray-200 dark:border-zinc-700/70 p-5 shadow-sm">
                  <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                    <CalendarClock size={18} className="text-[#EAB308]" />
                    Automated Jobs & Architecture
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900/50">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">Daily Native DB Backup</span>
                      <span className="font-bold text-[#1B6A31] dark:text-green-400">02:00 AM Daily</span>
                    </div>
                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900/50">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">Daily Dryer Notification Cron</span>
                      <span className="font-bold text-[#1B6A31] dark:text-green-400">08:30 AM Daily</span>
                    </div>
                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900/50">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">End-of-Month B/M Stock Job</span>
                      <span className="font-bold text-[#1B6A31] dark:text-green-400">1st Day · 00:01 AM</span>
                    </div>
                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900/50">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">Stack & Security</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <ShieldCheck size={14} className="text-[#1B6A31] dark:text-green-400" />
                        React/Vite · Node/Express · MongoDB · JWT
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <SystemUpdates />
            </div>
          )}

          {activeTab === 'invoice' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <SystemInvoice />
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <MissingRecords />
            </div>
          )}

          {activeTab === 'date-fix' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <LoftLeafDateFix />
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <ActivityLogs embedded />
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full w-full">
              <SystemBackup />
            </div>
          )}
        </main>
      </div>

      {showNyPreview && (
        <NewYear2027Splash
          username={currentUsername}
          sectionTitle="Developer Section"
          durationMs={10000}
          onComplete={() => setShowNyPreview(false)}
        />
      )}
    </div>
  );
}
