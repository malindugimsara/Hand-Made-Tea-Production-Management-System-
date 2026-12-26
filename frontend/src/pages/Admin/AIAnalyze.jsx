import React, { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import {
  Sparkles,
  UploadCloud,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Send,
  Copy,
  Check,
  RefreshCw,
  MessageSquare,
  Trash2,
  Bot,
  User,
} from 'lucide-react';
import api from '@/services/api';

const LANGUAGES = [
  { id: 'English', label: 'English' },
  { id: 'Sinhala', label: 'සිංහල' },
  { id: 'Singlish', label: 'Singlish' },
];

const CHAT_STARTERS = [
  'Summarize the key totals and averages in this report.',
  'Are there any unusual drops, losses, or high costs?',
  'Which items or days performed best and worst?',
  'Give 3 practical recommendations based on this report.',
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function parseSpreadsheetFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        const sheetTexts = [];
        const sheetSummaries = [];

        workbook.SheetNames.slice(0, 5).forEach((sheetName) => {
          const sheet = workbook.Sheets[sheetName];
          const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          const csv = XLSX.utils.sheet_to_csv(sheet);

          const numericTotals = {};
          if (rows.length > 0) {
            const keys = Object.keys(rows[0]);
            keys.forEach((k) => {
              let sum = 0;
              let count = 0;
              rows.forEach((r) => {
                const rawVal = r[k];
                const num =
                  typeof rawVal === 'number'
                    ? rawVal
                    : typeof rawVal === 'string' && rawVal.trim() !== ''
                    ? Number(rawVal.replace(/,/g, ''))
                    : NaN;
                if (Number.isFinite(num)) {
                  sum += num;
                  count++;
                }
              });
              if (count > 0) {
                numericTotals[k] = Number(sum.toFixed(2));
              }
            });
          }

          sheetSummaries.push({
            sheetName,
            rowCount: rows.length,
            columns: rows.length > 0 ? Object.keys(rows[0]).slice(0, 15) : [],
            totals: numericTotals,
          });

          sheetTexts.push(`=== Sheet: ${sheetName} (${rows.length} rows) ===\n${csv.slice(0, 7000)}`);
        });

        resolve({
          parsedText: sheetTexts.join('\n\n').slice(0, 18000),
          parsedSummary: {
            sheetCount: workbook.SheetNames.length,
            sheets: sheetSummaries,
          },
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to parse spreadsheet.'));
    reader.readAsArrayBuffer(file);
  });
}

export default function AIAnalyze() {
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [language, setLanguage] = useState('English');

  // Uploaded file payload stored in memory for automatic analysis & chat
  const [uploadedFile, setUploadedFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [copied, setCopied] = useState(false);

  // Interactive Chat state
  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const runAutoAnalysis = async (payload, targetLang = language) => {
    setAnalyzing(true);
    try {
      const res = await api.post('/api/ai/analyze-upload', {
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        fileBase64: payload.fileBase64,
        parsedText: payload.parsedText,
        parsedSummary: payload.parsedSummary,
        language: targetLang,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to analyze uploaded report.');
      }

      setAnalysis(data);
    } catch (error) {
      console.error('Upload analysis error:', error);
      toast.error(error.message || 'Could not analyze the uploaded report.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileSelected = async (file) => {
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error('File is too large. Maximum allowed size is 10 MB.');
      return;
    }

    const name = file.name || 'report';
    const lower = name.toLowerCase();
    const mimeType = file.type || '';

    const isSpreadsheet =
      lower.endsWith('.xlsx') ||
      lower.endsWith('.xls') ||
      lower.endsWith('.csv') ||
      mimeType.includes('spreadsheet') ||
      mimeType.includes('excel') ||
      mimeType === 'text/csv';

    const isPdf = lower.endsWith('.pdf') || mimeType === 'application/pdf';
    const isImage =
      mimeType.startsWith('image/') ||
      /\.(png|jpe?g|webp)$/i.test(lower);
    const isText =
      lower.endsWith('.txt') ||
      lower.endsWith('.json') ||
      mimeType.startsWith('text/');

    if (!isSpreadsheet && !isPdf && !isImage && !isText) {
      toast.error('Unsupported file type. Please upload PDF, Excel (.xlsx/.xls), CSV, or Image.');
      return;
    }

    setAnalysis(null);
    setMessages([]);
    setChatInput('');

    try {
      let payload = {
        fileName: name,
        size: file.size,
        mimeType: isPdf
          ? 'application/pdf'
          : isImage
          ? mimeType || 'image/png'
          : isSpreadsheet
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/plain',
        fileBase64: '',
        parsedText: '',
        parsedSummary: null,
        kind: isPdf ? 'pdf' : isImage ? 'image' : isSpreadsheet ? 'excel' : 'text',
      };

      if (isSpreadsheet) {
        const parsed = await parseSpreadsheetFile(file);
        payload.parsedText = parsed.parsedText;
        payload.parsedSummary = parsed.parsedSummary;
      } else if (isPdf || isImage) {
        payload.fileBase64 = await readFileAsBase64(file);
      } else {
        payload.parsedText = (await file.text()).slice(0, 18000);
      }

      setUploadedFile(payload);
      await runAutoAnalysis(payload, language);
    } catch (error) {
      console.error('File prepare error:', error);
      toast.error(error.message || 'Could not read the uploaded file.');
    }
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (uploadedFile && !analyzing) {
      runAutoAnalysis(uploadedFile, newLang);
    }
  };

  const handleSendChat = async (customText) => {
    const q = (typeof customText === 'string' ? customText : chatInput).trim();
    if (!q || !uploadedFile || chatLoading) return;

    const userMsg = { role: 'user', text: q };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChatOpen(true);

    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const hasExtracted = Boolean(analysis?.extractedContext && analysis.extractedContext.length > 150);
      const sendBinary =
        uploadedFile.fileBase64 && (!hasExtracted || uploadedFile.fileBase64.length <= 1500000);

      const res = await api.post('/api/ai/chat-upload', {
        fileName: uploadedFile.fileName,
        mimeType: uploadedFile.mimeType,
        fileBase64: sendBinary ? uploadedFile.fileBase64 : '',
        parsedText: uploadedFile.parsedText,
        extractedContext: analysis?.extractedContext || '',
        messages: messages,
        question: q,
        language,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to get AI reply.');
      }

      setMessages((prev) => [...prev, { role: 'model', text: data.reply || 'No response.' }]);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (error) {
      toast.error(error.message || 'Chat request failed.');
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: `Error: ${error.message || 'Unable to reply right now.'}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!analysis) return;
    const text = [
      `${analysis.headline || uploadedFile?.fileName}`,
      '',
      analysis.summary,
      '',
      ...(analysis.keyMetrics?.length
        ? ['Key Metrics:', ...analysis.keyMetrics.map((m) => `- ${m.label}: ${m.value}`), '']
        : []),
      'Key Highlights:',
      ...(analysis.highlights || []).map((h) => `- ${h}`),
      '',
      'Alerts & Observations:',
      ...(analysis.anomalies || []).map((a) => `- ${a}`),
      '',
      'Recommendations:',
      ...(analysis.recommendations || []).map((r) => `- ${r}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Analysis copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy.');
    }
  };

  const handleReset = () => {
    setUploadedFile(null);
    setAnalysis(null);
    setMessages([]);
    setChatInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const renderFileIcon = (kind) => {
    if (kind === 'excel') return <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    if (kind === 'image') return <ImageIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    return <FileText className="w-5 h-5 text-[#1B6A31] dark:text-green-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-zinc-800 pb-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#FEF9C3] dark:bg-amber-500/20 text-[#14532D] dark:text-[#FACC15]">
              <Sparkles className="w-5 h-5" />
            </span>
            AI Report Analyzer
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Upload any PDF, Excel, CSV, or report screenshot for instant automatic analysis and interactive AI chat.
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              disabled={analyzing || chatLoading}
              onClick={() => handleLanguageChange(l.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                language === l.id
                  ? 'bg-[#1B6A31] text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upload Dropzone (shown prominently when no file uploaded yet) */}
      {!uploadedFile && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const droppedFile = e.dataTransfer.files?.[0];
            if (droppedFile) handleFileSelected(droppedFile);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 ${
            isDragging
              ? 'border-[#1B6A31] bg-[#F0FAF2] dark:bg-emerald-950/30 scale-[1.01]'
              : 'border-gray-300 dark:border-zinc-700 hover:border-[#1B6A31] hover:bg-[#F8FAF8] dark:hover:bg-zinc-800/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.xlsx,.xls,.csv,.txt,.json,.png,.jpg,.jpeg,.webp"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F0FAF2] dark:bg-emerald-950/50 border border-[#8CC63F]/40 flex items-center justify-center mb-4">
            <UploadCloud className="w-8 h-8 text-[#1B6A31] dark:text-green-400" />
          </div>
          <h4 className="text-base sm:text-lg font-black text-gray-800 dark:text-white">
            Drop your report here or click to upload
          </h4>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1.5 max-w-md mx-auto">
            Supports exported <span className="font-bold text-[#1B6A31] dark:text-green-400">PDF</span>,{' '}
            <span className="font-bold text-[#1B6A31] dark:text-green-400">Excel (.xlsx / .xls)</span>,{' '}
            <span className="font-bold text-[#1B6A31] dark:text-green-400">CSV</span>, or{' '}
            <span className="font-bold text-[#1B6A31] dark:text-green-400">Report Images</span> (max 10 MB).
          </p>
          <button
            type="button"
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#1B6A31] hover:bg-[#14532D] text-white font-bold text-sm shadow-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <UploadCloud className="w-4 h-4 text-[#FACC15]" />
            Select Report File
          </button>
        </div>
      )}

      {/* Uploaded File Active Workspace */}
      {uploadedFile && (
        <div className="space-y-6">
          {/* Active File Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8FAF8] dark:bg-zinc-950/60 border border-gray-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                {renderFileIcon(uploadedFile.kind)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-gray-900 dark:text-white truncate max-w-[260px] sm:max-w-md">
                    {uploadedFile.fileName}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-gray-200/70 dark:bg-zinc-800 text-gray-600 dark:text-gray-300">
                    {formatBytes(uploadedFile.size)}
                  </span>
                  {analysis && (
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                        analysis.mode === 'gemini-ai'
                          ? 'bg-[#14532D] text-[#FACC15]'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      }`}
                    >
                      {analysis.mode === 'gemini-ai' ? 'Gemini AI' : 'Smart Summary'}
                    </span>
                  )}
                </div>
                {uploadedFile.parsedSummary?.sheets && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {uploadedFile.parsedSummary.sheets
                      .map((s) => `${s.sheetName}: ${s.rowCount} rows`)
                      .join(' • ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                disabled={!analysis || analyzing}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                type="button"
                onClick={() => runAutoAnalysis(uploadedFile, language)}
                disabled={analyzing}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[#1B6A31] dark:text-green-400 hover:bg-green-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                Re-Analyze
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={analyzing}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-100 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                New Report
              </button>
            </div>
          </div>

          {/* Loading State */}
          {analyzing && (
            <div className="py-16 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-10 h-10 animate-spin text-[#1B6A31] dark:text-green-400 mb-3" />
              <p className="text-sm font-bold text-gray-800 dark:text-white">
                Analyzing "{uploadedFile.fileName}"...
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Extracting metrics, trends, anomalies & recommendations
              </p>
            </div>
          )}

          {/* Automatic Analysis + Interactive Chat Grid */}
          {!analyzing && analysis && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* LEFT / TOP: Automatic Analysis Results */}
              <div className={`${chatOpen ? 'xl:col-span-7' : 'xl:col-span-12'} space-y-4`}>
                {analysis.aiNotice && (
                  <div className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-4 py-2.5">
                    {analysis.aiNotice}
                  </div>
                )}

                {/* Executive Summary Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#F0FAF2] to-[#FEFCE8]/60 dark:from-emerald-950/40 dark:to-zinc-900 border border-[#8CC63F]/45 dark:border-emerald-800/50">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-base font-black text-[#14532D] dark:text-emerald-300">
                      {analysis.headline || 'Automatic Report Summary'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setChatOpen((prev) => !prev)}
                      className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1B6A31] text-white text-xs font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {chatOpen ? 'Hide Chat' : 'Chat with AI'}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                    {analysis.summary}
                  </p>
                </div>

                {/* Extracted Key Metrics Grid */}
                {analysis.keyMetrics?.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {analysis.keyMetrics.map((metric, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-white dark:bg-zinc-950/70 border border-gray-200 dark:border-zinc-800 shadow-xs"
                      >
                        <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 truncate">
                          {metric.label}
                        </p>
                        <p className="text-sm sm:text-base font-black text-[#1B6A31] dark:text-green-400 mt-1 truncate">
                          {metric.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Highlights */}
                {analysis.highlights?.length > 0 && (
                  <div className="p-4 rounded-2xl bg-white dark:bg-zinc-950/50 border border-gray-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 mb-3">
                      <TrendingUp className="w-4 h-4" /> Key Highlights
                    </div>
                    <ul className="space-y-2">
                      {analysis.highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 dark:text-gray-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4A9E46] mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Anomalies */}
                {analysis.anomalies?.length > 0 && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-3">
                      <AlertTriangle className="w-4 h-4" /> Alerts & Observations
                    </div>
                    <ul className="space-y-2">
                      {analysis.anomalies.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommendations */}
                {analysis.recommendations?.length > 0 && (
                  <div className="p-4 rounded-2xl bg-white dark:bg-zinc-950/50 border border-gray-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#CA8A04] dark:text-[#FACC15] mb-3">
                      <Lightbulb className="w-4 h-4" /> Recommendations
                    </div>
                    <ul className="space-y-2">
                      {analysis.recommendations.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 dark:text-gray-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#EAB308] mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* RIGHT / BOTTOM: Interactive Chat About Uploaded Report */}
              {chatOpen && (
                <div className="xl:col-span-5 flex flex-col rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 shadow-sm overflow-hidden h-[540px]">
                  <div className="px-4 py-3 bg-[#14532D] text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#FACC15]" />
                      <div>
                        <h4 className="text-sm font-black leading-tight">Chat With This Report</h4>
                        <p className="text-[11px] text-[#FEF9C3]/80">Ask anything in English, සිංහල or Singlish</p>
                      </div>
                    </div>
                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setMessages([])}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#FEF08A] cursor-pointer"
                      >
                        Clear Chat
                      </button>
                    )}
                  </div>

                  {/* Chat Message Stream */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messages.length === 0 ? (
                      <div className="space-y-3 py-2">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                          Need deeper details? Pick a question or type your own below:
                        </p>
                        <div className="flex flex-col gap-2">
                          {CHAT_STARTERS.map((starter) => (
                            <button
                              key={starter}
                              type="button"
                              onClick={() => handleSendChat(starter)}
                              className="text-left text-xs font-semibold px-3.5 py-2.5 rounded-xl bg-[#F8FAF8] dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 hover:border-[#1B6A31] hover:text-[#1B6A31] dark:hover:text-green-400 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                            >
                              {starter}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      messages.map((m, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start gap-2.5 ${
                            m.role === 'user' ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {m.role !== 'user' && (
                            <div className="w-7 h-7 rounded-lg bg-[#14532D] text-[#FACC15] flex items-center justify-center shrink-0 mt-0.5">
                              <Bot className="w-4 h-4" />
                            </div>
                          )}

                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                              m.role === 'user'
                                ? 'bg-[#1B6A31] text-white rounded-tr-xs'
                                : 'bg-[#F8FAF8] dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-gray-800 dark:text-gray-200 rounded-tl-xs'
                            }`}
                          >
                            {m.text}
                          </div>

                          {m.role === 'user' && (
                            <div className="w-7 h-7 rounded-lg bg-[#FEF9C3] text-[#14532D] flex items-center justify-center shrink-0 mt-0.5">
                              <User className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                      ))
                    )}

                    {chatLoading && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <div className="w-7 h-7 rounded-lg bg-[#14532D] text-[#FACC15] flex items-center justify-center shrink-0">
                          <Loader2 className="w-4 h-4 animate-spin" />
                        </div>
                        <span>Thinking...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Chat Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChat();
                    }}
                    className="p-3 border-t border-gray-200 dark:border-zinc-800 bg-[#F8FAF8] dark:bg-zinc-900/60 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask about this report..."
                      className="flex-1 bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 focus:border-[#1B6A31] rounded-xl px-3 py-2 text-xs sm:text-sm outline-none dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading || !chatInput.trim()}
                      className="p-2.5 rounded-xl bg-[#1B6A31] hover:bg-[#14532D] text-white disabled:opacity-50 cursor-pointer transition-colors shrink-0"
                      aria-label="Send chat message"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
