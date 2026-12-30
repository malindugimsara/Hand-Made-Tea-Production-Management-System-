import React, { useState, useEffect } from 'react';
import { HardDrive, RefreshCw, Download, Search, Zap, X, Database, Loader2 } from 'lucide-react';
import api from '@/services/api';

export default function SystemBackup() {
    const [backups, setBackups] = useState([]);
    const [storagePath, setStoragePath] = useState('D:\\Athukorala\\Backup');
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = (message, type = 'info') => {
        setAlert({ show: true, message, type });
        setTimeout(() => {
            setAlert({ show: false, message: '', type: '' });
        }, 6000);
    };

    const loadBackups = async () => {
        try {
            setFetching(true);
            const res = await api.get('/api/backup/list');
            const data = await res.json();

            if (data.success) {
                setBackups(data.backups || []);
                if (data.storagePath) setStoragePath(data.storagePath);
                if (data.isRunning) setLoading(true);
            } else {
                showAlert(data.message || 'Failed to read local backup directory.', 'error');
            }
        } catch {
            showAlert('Unable to reach backend. Check if server is running.', 'error');
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        loadBackups();
    }, []);

    const handleTriggerBackup = async () => {
        if (loading) return;

        setLoading(true);
        showAlert('Manual backup initiated. Exporting database...', 'info');

        try {
            const res = await api.post('/api/backup/trigger');
            const data = await res.json();

            if (data.success) {
                showAlert('Backup finished successfully and saved locally!', 'success');
                await loadBackups();
            } else {
                showAlert(data.message || 'Backup script encountered an error.', 'error');
            }
        } catch {
            showAlert('Network error while running backup.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const filteredBackups = backups.filter((b) =>
        (b.filename || b.name || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const alertStyles = {
        success: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
        error: 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50',
        info: 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/50',
    };

    return (
        <div className="p-5 sm:p-8 max-w-6xl mx-auto font-sans text-slate-800 dark:text-slate-100 space-y-6">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-[#1B6A31] dark:text-green-400 border border-emerald-200/70 dark:border-emerald-800/50">
                        <HardDrive size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                            System Backup Management
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Manage automated snapshots and trigger manual local database dumps.
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleTriggerBackup}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:opacity-95 text-white font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <>
                            <Loader2 size={16} className="animate-spin text-[#FACC15]" />
                            Creating Backup...
                        </>
                    ) : (
                        <>
                            <Zap size={16} className="text-[#FACC15]" />
                            Run Manual Backup Now
                        </>
                    )}
                </button>
            </div>

            {/* Notification Banner */}
            {alert.show && (
                <div
                    className={`px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between gap-3 ${
                        alertStyles[alert.type] || alertStyles.info
                    }`}
                >
                    <span>{alert.message}</span>
                    <button
                        onClick={() => setAlert({ show: false, message: '', type: '' })}
                        className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Status Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700/70 rounded-2xl p-5 shadow-xs">
                    <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                        Local Storage Directory
                    </span>
                    <code className="block font-mono text-xs text-slate-700 dark:text-slate-200 bg-gray-100 dark:bg-zinc-900 px-3 py-1.5 rounded-lg break-all border border-gray-200/70 dark:border-zinc-700">
                        {storagePath}
                    </code>
                </div>

                <div className="bg-white dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700/70 rounded-2xl p-5 shadow-xs">
                    <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                        Total Backups Available
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-white">
                        {backups.length} archives
                    </span>
                </div>

                <div className="bg-white dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700/70 rounded-2xl p-5 shadow-xs">
                    <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                        Engine State
                    </span>
                    <span
                        className={`text-lg font-black flex items-center gap-2 ${
                            loading
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[#1B6A31] dark:text-green-400'
                        }`}
                    >
                        <span
                            className={`w-2.5 h-2.5 rounded-full ${
                                loading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                            }`}
                        />
                        {loading ? 'Backup in Progress' : 'System Ready'}
                    </span>
                </div>
            </div>

            {/* Backup Records Table Area */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 px-5 py-4 border-b border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-800/50">
                    <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                        <Database size={17} className="text-[#1B6A31] dark:text-green-400" />
                        Local Archive History
                    </h3>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-56">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search backups..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-zinc-950 border border-gray-300 dark:border-zinc-700 rounded-xl text-sm text-slate-800 dark:text-slate-100 outline-none focus:border-[#1B6A31]"
                            />
                        </div>
                        <button
                            onClick={loadBackups}
                            title="Refresh list"
                            className="p-2 rounded-xl bg-white dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-300 dark:border-zinc-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                        >
                            <RefreshCw size={15} className={fetching ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                <th className="py-3 px-5">File / Folder Name</th>
                                <th className="py-3 px-5">Creation Date</th>
                                <th className="py-3 px-5">Archive Size</th>
                                <th className="py-3 px-5">Type</th>
                                <th className="py-3 px-5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                            {fetching ? (
                                <tr>
                                    <td colSpan="5" className="py-10 px-5 text-center text-sm text-slate-400">
                                        Scanning local backup folder...
                                    </td>
                                </tr>
                            ) : filteredBackups.length > 0 ? (
                                filteredBackups.map((item, index) => {
                                    const displayName = item.filename || item.name;
                                    const isAuto = displayName.includes('auto') || !displayName.includes('manual');
                                    const dateStr = item.createdAt
                                        ? new Date(item.createdAt).toLocaleString()
                                        : 'N/A';

                                    return (
                                        <tr
                                            key={displayName + index}
                                            className="hover:bg-gray-50/80 dark:hover:bg-zinc-800/40 transition-colors text-sm"
                                        >
                                            <td className="py-3.5 px-5 font-bold text-slate-800 dark:text-slate-200">
                                                <span className="mr-2">🗄️</span>
                                                {displayName}
                                            </td>
                                            <td className="py-3.5 px-5 text-slate-600 dark:text-slate-400">
                                                {dateStr}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 border border-gray-200/70 dark:border-zinc-700">
                                                    {item.sizeFormatted || 'Unknown'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                                                        isAuto
                                                            ? 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300'
                                                            : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                                                    }`}
                                                >
                                                    {isAuto ? 'Scheduled' : 'Manual'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <a
                                                    href={`${api.BASE_URL}/api/backup/download/${encodeURIComponent(displayName)}?token=${encodeURIComponent(api.getToken() || '')}`}
                                                    download
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 hover:text-[#1B6A31] dark:hover:text-green-400 border border-gray-200 dark:border-zinc-700 text-xs font-bold transition-colors"
                                                >
                                                    <Download size={13} /> Download
                                                </a>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="py-10 px-5 text-center text-sm text-slate-400">
                                        {searchQuery
                                            ? 'No backup files match your query.'
                                            : 'No backup records found in local directory.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
