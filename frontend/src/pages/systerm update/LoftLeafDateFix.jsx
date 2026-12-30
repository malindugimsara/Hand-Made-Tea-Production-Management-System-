import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  CalendarRange,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Loader2,
  CheckSquare,
  Square,
  ShieldAlert,
  X,
  Save,
} from 'lucide-react';
import api from '@/services/api';

const formatSampleSummary = (sample) => {
  if (!sample?.isEntered) return 'Not entered';
  return `Best ${sample.bestPct}% · Below ${sample.belowBestPct}% · Poor ${sample.poorPct}%`;
};

export default function LoftLeafDateFix() {
  const [sourceDate, setSourceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [checkingConflicts, setCheckingConflicts] = useState(false);
  const [conflictReport, setConflictReport] = useState(null);
  const [resolutions, setResolutions] = useState({});
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [applyingFix, setApplyingFix] = useState(false);

  const loadSourceRecords = useCallback(async () => {
    if (!sourceDate) return;
    setLoadingRecords(true);
    setConflictReport(null);
    setResolutions({});
    try {
      const res = await api.get(`/api/factory-loft-leaf/report?date=${encodeURIComponent(sourceDate)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load Loft Leaf records.');
      }
      const rows = data.data || [];
      setRecords(rows);
      setSelectedIds(rows.map((r) => String(r._id)));
    } catch (error) {
      toast.error(error.message || 'Error loading records.');
      setRecords([]);
      setSelectedIds([]);
    } finally {
      setLoadingRecords(false);
    }
  }, [sourceDate]);

  useEffect(() => {
    loadSourceRecords();
  }, [loadSourceRecords]);

  // Reset conflict preview whenever targetDate or selection changes
  useEffect(() => {
    setConflictReport(null);
    setResolutions({});
  }, [targetDate, selectedIds]);

  const toggleSelectAll = () => {
    if (selectedIds.length === records.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => String(r._id)));
    }
  };

  const toggleRow = (id) => {
    const strId = String(id);
    setSelectedIds((prev) =>
      prev.includes(strId) ? prev.filter((item) => item !== strId) : [...prev, strId]
    );
  };

  const handleCheckBeforeSave = async () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least one route record.');
      return;
    }
    if (!targetDate) {
      toast.error('Please choose the correct Target Date.');
      return;
    }
    if (sourceDate === targetDate) {
      toast.error('Source Date and Target Date are the same. Pick the corrected date.');
      return;
    }

    setCheckingConflicts(true);
    try {
      const res = await api.post('/api/factory-loft-leaf/check-date-conflicts', {
        recordIds: selectedIds,
        newDate: targetDate,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Conflict check failed.');
      }

      const defaultResolutions = {};
      (data.items || []).forEach((item) => {
        if (item.hasConflict) {
          // Safe default before user explicitly chooses Merge or Overwrite
          defaultResolutions[item.recordId] = 'skip';
        }
      });

      setResolutions(defaultResolutions);
      setConflictReport(data);
      setShowReviewModal(true);
    } catch (error) {
      toast.error(error.message || 'Failed to check date conflicts.');
    } finally {
      setCheckingConflicts(false);
    }
  };

  const handleApplyDateFix = async () => {
    if (!conflictReport) return;
    setApplyingFix(true);
    const toastId = toast.loading('Updating Loft Leaf record dates...');
    try {
      const res = await api.post('/api/factory-loft-leaf/fix-date-apply', {
        recordIds: selectedIds,
        newDate: targetDate,
        resolutions,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update dates.');
      }

      toast.success(data.message || 'Dates updated successfully!', { id: toastId, duration: 5000 });
      setShowReviewModal(false);
      setConflictReport(null);
      await loadSourceRecords();
    } catch (error) {
      toast.error(error.message || 'Error applying date fix.', { id: toastId });
    } finally {
      setApplyingFix(false);
    }
  };

  const conflictItems = (conflictReport?.items || []).filter((i) => i.hasConflict);
  const readyItems = (conflictReport?.items || []).filter((i) => !i.hasConflict);

  return (
    <div className="p-5 sm:p-8 max-w-6xl mx-auto font-sans text-slate-800 dark:text-slate-100 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#1B6A31] dark:text-green-400 border border-emerald-200/70 dark:border-emerald-800/50">
            <CalendarRange size={24} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Loft Leaf Date Fixer
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Move mistakenly dated Daily Green Leaf Count records with pre-save conflict detection.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadSourceRecords}
          disabled={loadingRecords}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={loadingRecords ? 'animate-spin' : ''} />
          Reload Date
        </button>
      </div>

      {/* Step Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50/80 dark:bg-zinc-800/60 p-5 rounded-2xl border border-gray-200 dark:border-zinc-700/70 items-end">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1.5">
            1. Wrong Date (Saved Date)
          </label>
          <input
            type="date"
            value={sourceDate}
            onChange={(e) => setSourceDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#1B6A31]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1B6A31] dark:text-green-400 mb-1.5">
            2. Correct Date (Move To)
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#1B6A31]"
          />
        </div>

        <div>
          <button
            type="button"
            onClick={handleCheckBeforeSave}
            disabled={checkingConflicts || loadingRecords || selectedIds.length === 0}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:opacity-95 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checkingConflicts ? (
              <>
                <Loader2 size={16} className="animate-spin text-[#FACC15]" />
                Checking Conflicts...
              </>
            ) : (
              <>
                <ShieldAlert size={16} className="text-[#FACC15]" />
                Check Conflicts & Preview ({selectedIds.length})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Records List for Wrong Date */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-800/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAll}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B6A31] dark:text-green-400 hover:underline disabled:opacity-40 cursor-pointer"
            >
              {records.length > 0 && selectedIds.length === records.length ? (
                <CheckSquare size={15} />
              ) : (
                <Square size={15} />
              )}
              {records.length > 0 && selectedIds.length === records.length ? 'Deselect All' : 'Select All'}
            </button>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {records.length} record(s) found on {sourceDate}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Selected: {selectedIds.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 w-10">Pick</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Leaf Qty</th>
                <th className="py-3 px-4">Arrival</th>
                <th className="py-3 px-4">Factory Sample</th>
                <th className="py-3 px-4">Collector Sample</th>
                <th className="py-3 px-4">Supervisor / Collector</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-xs sm:text-sm">
              {loadingRecords ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" /> Loading Loft Leaf records...
                    </span>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400">
                    No Loft Leaf records found for {sourceDate}.
                  </td>
                </tr>
              ) : (
                records.map((rec) => {
                  const idStr = String(rec._id);
                  const isChecked = selectedIds.includes(idStr);
                  return (
                    <tr
                      key={idStr}
                      onClick={() => toggleRow(idStr)}
                      className={`cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-emerald-50/60 dark:bg-emerald-950/25'
                          : 'hover:bg-gray-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRow(idStr)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 accent-[#1B6A31] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-black text-slate-800 dark:text-white">
                        {rec.route}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1B6A31] dark:text-green-400">
                        {Number(rec.totalLeafQtyKg || 0).toFixed(2)} kg
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {rec.arrivalTime || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {formatSampleSummary(rec.factorySample)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {formatSampleSummary(rec.collectorSample)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                        {rec.factorySupervisorName || rec.leafCollectorName || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PRE-SAVE CONFLICT REVIEW & CONFIRMATION MODAL */}
      {showReviewModal && conflictReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl border border-gray-200 dark:border-zinc-700 flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-800/70">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    conflictItems.length > 0
                      ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-100 dark:bg-emerald-900/40 text-[#1B6A31] dark:text-green-400'
                  }`}
                >
                  {conflictItems.length > 0 ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {conflictItems.length > 0
                      ? `Conflicts Found Before Saving (${conflictItems.length})`
                      : 'No Conflicts — Ready to Update Dates'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                    Moving from <span className="font-bold">{sourceDate}</span>
                    <ArrowRight size={12} />
                    <span className="font-bold text-[#1B6A31] dark:text-green-400">{targetDate}</span>
                    <span>· {readyItems.length} ready · {conflictItems.length} conflict(s)</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-zinc-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Conflict Details List */}
              {conflictItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    <AlertTriangle size={14} />
                    Review Each Conflict & Choose Action Before Saving
                  </div>

                  {conflictItems.map((item) => {
                    const action = resolutions[item.recordId] || 'skip';
                    return (
                      <div
                        key={item.recordId}
                        className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 mr-2">
                              Route: {item.route}
                            </span>
                            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                              {item.conflictReason}
                            </span>
                          </div>

                          <select
                            value={action}
                            onChange={(e) =>
                              setResolutions((prev) => ({ ...prev, [item.recordId]: e.target.value }))
                            }
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
                          >
                            <option value="skip">Skip (Keep Existing & Source)</option>
                            <option value="merge">Merge Samples into {targetDate}</option>
                            <option value="overwrite">Overwrite {targetDate} Record</option>
                          </select>
                        </div>

                        {/* Side-by-side comparison */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700">
                            <p className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
                              Source Record ({item.source.date})
                            </p>
                            <p className="font-bold text-slate-800 dark:text-slate-200">
                              Leaf Qty: {item.source.totalLeafQtyKg.toFixed(2)} kg · Arrival: {item.source.arrivalTime || '—'}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                              Factory: {formatSampleSummary(item.source.factorySample)}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              Collector: {formatSampleSummary(item.source.collectorSample)}
                            </p>
                          </div>

                          {item.conflictingTarget && (
                            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-800/40">
                              <p className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
                                Already Existing on {item.conflictingTarget.date}
                              </p>
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                Leaf Qty: {item.conflictingTarget.totalLeafQtyKg.toFixed(2)} kg · Arrival: {item.conflictingTarget.arrivalTime || '—'}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400 mt-1">
                                Factory: {formatSampleSummary(item.conflictingTarget.factorySample)}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400">
                                Collector: {formatSampleSummary(item.conflictingTarget.collectorSample)}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Ready Routes Summary */}
              {readyItems.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> Ready to Move Cleanly ({readyItems.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {readyItems.map((item) => (
                      <span
                        key={item.recordId}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800/40 text-xs font-bold text-slate-700 dark:text-slate-200"
                      >
                        {item.route} ({item.source.totalLeafQtyKg.toFixed(1)} kg)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-800/60 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes will only be saved after you click Confirm.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  disabled={applyingFix}
                  className="px-4 py-2 rounded-xl bg-gray-200/80 dark:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-300 dark:hover:bg-zinc-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyDateFix}
                  disabled={applyingFix}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:opacity-95 text-white text-xs font-black shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {applyingFix ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Confirm & Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
