import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity,
  RefreshCw,
  Search,
  FilterX,
  Eye,
  X,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Layers,
  FileDown,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '@/services/api';

const ACTION_BADGE_MAP = {
  CREATE: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50',
  UPDATE: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50',
  DELETE: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50',
  LOGIN: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50',
  LOGOUT: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-slate-300 dark:border-zinc-700',
};

const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

export default function ActivityLogs({ embedded = false }) {
  const navigate = useNavigate();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  // Filter options from backend
  const [sections, setSections] = useState([]);
  const [usernames, setUsernames] = useState([]);

  // Active Filters
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [usernameFilter, setUsernameFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Pagination state
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Guard standalone access to Developer role only
  useEffect(() => {
    const currentRole = localStorage.getItem('userRole') || localStorage.getItem('role') || '';
    if (currentRole !== 'Developer') {
      toast.error('Access Denied. Restricted to Developers only.');
      navigate('/', { replace: true });
    }
  }, [navigate]);

  const buildFilterParams = useCallback(
    (extraParams = {}) => {
      const params = new URLSearchParams(extraParams);
      if (search.trim()) params.set('search', search.trim());
      if (actionFilter !== 'ALL') params.set('action', actionFilter);
      if (sectionFilter !== 'ALL') params.set('section', sectionFilter);
      if (usernameFilter.trim()) params.set('username', usernameFilter.trim());
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return params;
    },
    [search, actionFilter, sectionFilter, usernameFilter, startDate, endDate]
  );

  const fetchFilterMetadata = useCallback(async () => {
    try {
      const res = await api.get('/api/activity-logs/filters');
      if (res.ok) {
        const data = await res.json();
        setSections(data.sections || []);
        setUsernames(data.usernames || []);
      }
    } catch {
      // Non-critical filter metadata failure
    }
  }, []);

  const fetchLogs = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      try {
        const params = buildFilterParams({
          page: String(targetPage),
          limit: '25',
          paginate: 'true',
        });

        const res = await api.get(`/api/activity-logs?${params.toString()}`);
        if (!res.ok) {
          throw new Error('Failed to load activity logs');
        }
        const json = await res.json();
        setLogs(json.data || []);
        if (json.pagination) {
          setPagination(json.pagination);
        }
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Unable to fetch activity logs');
      } finally {
        setLoading(false);
      }
    },
    [page, buildFilterParams]
  );

  const handleDownloadPDF = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    const toastId = toast.loading('Generating Activity Log PDF...');

    try {
      const params = buildFilterParams({ all: 'true' });
      const res = await api.get(`/api/activity-logs?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to fetch logs for PDF export');
      }
      const json = await res.json();
      const exportLogs = json.data || [];

      if (exportLogs.length === 0) {
        toast.error('No activity logs available to export.', { id: toastId });
        return;
      }

      const doc = new jsPDF('landscape');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      try {
        const logoRes = await fetch('/logo.png');
        if (logoRes.ok) {
          const blob = await logoRes.blob();
          const dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
          doc.addImage(dataUrl, 'PNG', 14, 10, 22, 22, '', 'FAST');
        }
      } catch {
        // Logo optional
      }

      doc.setFontSize(17);
      doc.setTextColor(27, 106, 49);
      doc.setFont(undefined, 'bold');
      doc.text('ATHUKORALA GROUP (PVT) LTD', 40, 17);

      doc.setFontSize(13);
      doc.setTextColor(40, 40, 40);
      doc.text('SYSTEM ACTIVITY LOG REPORT', 40, 24);

      const filterParts = [];
      if (actionFilter !== 'ALL') filterParts.push(`Action: ${actionFilter}`);
      if (sectionFilter !== 'ALL') filterParts.push(`Section: ${sectionFilter}`);
      if (usernameFilter) filterParts.push(`User: ${usernameFilter}`);
      if (startDate || endDate) filterParts.push(`Date: ${startDate || '...'} to ${endDate || '...'}`);
      if (search.trim()) filterParts.push(`Search: "${search.trim()}"`);

      const subtitle =
        filterParts.length > 0
          ? `Filters — ${filterParts.join(' | ')}`
          : `All Recent Activities (${exportLogs.length} records)`;

      doc.setFontSize(9.5);
      doc.setTextColor(90, 90, 90);
      doc.setFont(undefined, 'normal');
      doc.text(subtitle, 40, 30);

      const now = new Date();
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);
      doc.text(`Generated: ${now.toLocaleString('en-LK')}`, pageWidth - 14, 18, { align: 'right' });
      doc.text(`Total Exported: ${exportLogs.length}`, pageWidth - 14, 24, { align: 'right' });

      const tableRows = exportLogs.map((log) => [
        formatDateTime(log.createdAt),
        log.username || '—',
        log.role || '—',
        log.action || '—',
        log.section || '—',
        log.module || '—',
        `${log.method || ''} ${log.endpoint || ''}`.trim(),
        log.recordId || '—',
        log.ipAddress || '—',
      ]);

      const actionPdfStyles = {
        CREATE: { fillColor: [209, 250, 229], textColor: [6, 95, 70] },
        UPDATE: { fillColor: [254, 243, 199], textColor: [146, 64, 14] },
        DELETE: { fillColor: [254, 226, 226], textColor: [153, 27, 27] },
        LOGIN: { fillColor: [219, 234, 254], textColor: [30, 64, 175] },
        LOGOUT: { fillColor: [241, 245, 249], textColor: [51, 65, 85] },
      };

      autoTable(doc, {
        startY: 38,
        head: [['Timestamp', 'User', 'Role', 'Action', 'Section', 'Module', 'Endpoint', 'Record ID', 'IP Address']],
        body: tableRows,
        theme: 'grid',
        headStyles: {
          fillColor: [27, 106, 49],
          textColor: 255,
          fontSize: 8,
          fontStyle: 'bold',
          halign: 'center',
        },
        bodyStyles: {
          fontSize: 7.5,
          textColor: [35, 35, 35],
          cellPadding: 2.2,
          overflow: 'linebreak',
        },
        columnStyles: {
          0: { cellWidth: 34 },
          1: { cellWidth: 24, fontStyle: 'bold' },
          2: { cellWidth: 20, halign: 'center' },
          3: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
          4: { cellWidth: 24 },
          5: { cellWidth: 32 },
          6: { cellWidth: 56 },
          7: { cellWidth: 36 },
          8: { cellWidth: 25 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            const act = String(data.cell.raw || '').toUpperCase();
            if (actionPdfStyles[act]) {
              data.cell.styles.fillColor = actionPdfStyles[act].fillColor;
              data.cell.styles.textColor = actionPdfStyles[act].textColor;
            }
          }
        },
      });

      const finalUserName = localStorage.getItem('username') || localStorage.getItem('userName') || 'Developer';
      let finalY = (doc.lastAutoTable?.finalY || 45) + 14;
      if (finalY > pageHeight - 25) {
        doc.addPage();
        finalY = 25;
      }

      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated By: ${finalUserName}`, 14, finalY);

      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(128, 128, 128);
        doc.text(
          `Page ${i} of ${pageCount} - Generated by Unified Management System`,
          pageWidth / 2,
          pageHeight - 8,
          { align: 'center' }
        );
      }

      const dateTag = new Date().toISOString().split('T')[0];
      doc.save(`System_Activity_Logs_${dateTag}.pdf`);
      toast.success('Activity Log PDF downloaded!', { id: toastId });
    } catch (err) {
      console.error('Activity Log PDF export error:', err);
      toast.error(err.message || 'Failed to generate PDF', { id: toastId });
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    fetchFilterMetadata();
  }, [fetchFilterMetadata]);

  useEffect(() => {
    fetchLogs(page);
  }, [fetchLogs, page]);

  const handleResetFilters = () => {
    setSearch('');
    setActionFilter('ALL');
    setSectionFilter('ALL');
    setUsernameFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search) ||
    actionFilter !== 'ALL' ||
    sectionFilter !== 'ALL' ||
    Boolean(usernameFilter) ||
    Boolean(startDate) ||
    Boolean(endDate);

  return (
    <div className={embedded ? 'p-2 sm:p-4' : 'p-4 md:p-8 max-w-7xl mx-auto min-h-screen'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-200 dark:border-zinc-800">
        <div>
          <h2 className="text-2xl font-black text-gray-800 dark:text-gray-100 flex items-center gap-2.5">
            <Activity className="text-emerald-600 dark:text-emerald-400" size={26} />
            System Activity Log
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Audit trail of user logins, creations, edits, and deletions across all system sections.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
            <ShieldCheck size={14} /> 180-Day Auto-Retention
          </span>
          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={downloadingPdf || loading || pagination.total === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileDown size={14} />
            {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={() => {
              fetchFilterMetadata();
              fetchLogs(page);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-200 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-gray-50 dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800 rounded-2xl p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Username, module, ID, endpoint..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {/* Action */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              Action
            </label>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="ALL">All Actions</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
              <option value="LOGIN">LOGIN</option>
              <option value="LOGOUT">LOGOUT</option>
            </select>
          </div>

          {/* Section */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              Section
            </label>
            <select
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="ALL">All Sections</option>
              {sections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          {/* User */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              User
            </label>
            <select
              value={usernameFilter}
              onChange={(e) => {
                setUsernameFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="">All Users</option>
              {usernames.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          {/* Clear */}
          <div className="flex items-end">
            <button
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold rounded-lg border transition-colors ${
                hasActiveFilters
                  ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50 hover:bg-rose-100'
                  : 'bg-gray-100 dark:bg-zinc-800 text-gray-400 border-transparent cursor-not-allowed'
              }`}
            >
              <FilterX size={15} /> Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-3 border-t border-gray-200/70 dark:border-zinc-800">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <div className="sm:col-span-2 flex items-end justify-end">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              Showing <span className="font-bold text-gray-800 dark:text-gray-200">{logs.length}</span> of{' '}
              <span className="font-bold text-gray-800 dark:text-gray-200">{pagination.total}</span> logs
            </span>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">
            Loading activity logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">
            No activity logs matched the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-950/70 border-b border-gray-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Section / Module</th>
                  <th className="py-3 px-4">Endpoint / Record ID</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-sm">
                {logs.map((log) => (
                  <tr
                    key={log._id}
                    className="hover:bg-gray-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-gray-400 shrink-0" />
                        {formatDateTime(log.createdAt)}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1">
                          <User size={13} className="text-emerald-600 dark:text-emerald-400" />
                          {log.username}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-700">
                          {log.role}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          ACTION_BADGE_MAP[log.action] || ACTION_BADGE_MAP.LOGOUT
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
                        <Layers size={13} className="text-gray-400 shrink-0" />
                        {log.section}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{log.module}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-gray-700 dark:text-gray-300">
                        <span className="font-bold text-gray-500 mr-1.5">{log.method}</span>
                        {log.endpoint}
                      </div>
                      {log.recordId && (
                        <div className="font-mono text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                          ID: {log.recordId}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 dark:bg-zinc-800 dark:hover:bg-emerald-900/30 dark:text-gray-200 dark:hover:text-emerald-300 transition-colors"
                      >
                        <Eye size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950/60">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!pagination.hasPrevPage || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.hasNextPage || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    ACTION_BADGE_MAP[selectedLog.action] || ACTION_BADGE_MAP.LOGOUT
                  }`}
                >
                  {selectedLog.action}
                </span>
                <h3 className="font-black text-gray-800 dark:text-gray-100 text-base">
                  {selectedLog.section} — {selectedLog.module}
                </h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 dark:bg-zinc-950/60 p-4 rounded-xl border border-gray-200 dark:border-zinc-800 text-xs">
                <div>
                  <span className="text-gray-400 font-bold uppercase block">User</span>
                  <span className="font-bold text-gray-800 dark:text-gray-100">
                    {selectedLog.username} ({selectedLog.role})
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase block">Timestamp</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100">
                    {formatDateTime(selectedLog.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase block">Endpoint</span>
                  <span className="font-mono text-gray-800 dark:text-gray-200">
                    {selectedLog.method} {selectedLog.endpoint}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase block">Record ID / Status</span>
                  <span className="font-mono text-gray-800 dark:text-gray-200">
                    {selectedLog.recordId || '—'} (HTTP {selectedLog.statusCode})
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase block">IP Address</span>
                  <span className="font-mono text-gray-800 dark:text-gray-200">
                    {selectedLog.ipAddress || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase block">User Agent</span>
                  <span className="text-gray-700 dark:text-gray-300 break-all">
                    {selectedLog.userAgent || '—'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  Sanitized Request Payload
                </h4>
                <pre className="bg-zinc-950 text-emerald-300 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-72 border border-zinc-800">
                  {selectedLog.payload
                    ? JSON.stringify(selectedLog.payload, null, 2)
                    : '// No request body payload'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
