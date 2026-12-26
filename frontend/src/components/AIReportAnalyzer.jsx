import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Sparkles,
  X,
  Loader2,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Send,
  Copy,
  Check,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import api from '@/services/api';

const LANGUAGES = [
  { id: 'English', label: 'English' },
  { id: 'Sinhala', label: 'සිංහල' },
  { id: 'Singlish', label: 'Singlish' },
];

const QUICK_QUESTIONS = [
  'What is the main highlight of this report?',
  'Are there any unusual drops or high costs?',
  'What should we improve next?',
];

export default function AIReportAnalyzer({
  reportTitle = 'Report',
  sectionName = 'Operations',
  reportData = null,
  disabled = false,
  className = '',
  buttonLabel = 'AI Analyze',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);

  const runAnalysis = useCallback(
    async (customQuestion = '', targetLang = language) => {
      if (!reportData) {
        toast.error('No report data available to analyze.');
        return;
      }

      setLoading(true);
      try {
        const res = await api.post('/api/ai/analyze-report', {
          sectionName,
          reportTitle,
          summaryData: reportData,
          question: customQuestion,
          language: targetLang,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || 'Failed to analyze report.');
        }

        setAnalysis(data);
      } catch (error) {
        console.error('AI Analyze error:', error);
        toast.error(error.message || 'Could not analyze report.');
      } finally {
        setLoading(false);
      }
    },
    [reportData, sectionName, reportTitle, language]
  );

  const handleOpen = () => {
    setIsOpen(true);
    setQuestion('');
    runAnalysis('', language);
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (isOpen) {
      runAnalysis(question, newLang);
    }
  };

  const handleAskQuestion = (e) => {
    if (e) e.preventDefault();
    if (!question.trim() || loading) return;
    runAnalysis(question.trim(), language);
  };

  const handleCopy = async () => {
    if (!analysis) return;
    const text = [
      `${analysis.headline || reportTitle}`,
      '',
      analysis.summary,
      '',
      analysis.answer ? `Answer: ${analysis.answer}\n` : '',
      'Highlights:',
      ...(analysis.highlights || []).map((h) => `- ${h}`),
      '',
      'Alerts & Anomalies:',
      ...(analysis.anomalies || []).map((a) => `- ${a}`),
      '',
      'Recommendations:',
      ...(analysis.recommendations || []).map((r) => `- ${r}`),
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Insights copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy.');
    }
  };

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled || !reportData}
        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:from-[#166534] hover:to-[#228B22] text-[#FEF9C3] border border-[#EAB308]/60 ${className}`}
        title="Analyze this report with AI"
      >
        <Sparkles className="w-4 h-4 text-[#FACC15] shrink-0" />
        <span>{buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/50 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-[#8CC63F]/40 dark:border-zinc-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#14532D] via-[#1B6A31] to-[#14532D] px-5 py-4 flex items-center justify-between gap-3 border-b border-[#EAB308]/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#14532D] flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-black text-white truncate">
                      AI Report Analyzer
                    </h3>
                    {analysis && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          analysis.mode === 'gemini-ai'
                            ? 'bg-[#FACC15] text-[#14532D]'
                            : 'bg-white/15 text-[#FEF08A] border border-[#FEF08A]/30'
                        }`}
                      >
                        {analysis.mode === 'gemini-ai' ? 'Gemini AI' : 'Smart Summary'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#FEF9C3]/85 font-medium truncate">
                    {sectionName} • {reportTitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                aria-label="Close AI Analyzer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Toolbar: Language Switcher + Actions */}
            <div className="px-5 py-3 bg-[#F8FAF8] dark:bg-zinc-950/60 border-b border-gray-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleLanguageChange(l.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      language === l.id
                        ? 'bg-[#1B6A31] text-white shadow-xs'
                        : 'bg-white dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!analysis || loading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-700 disabled:opacity-50 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => runAnalysis(question, language)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[#1B6A31] dark:text-green-400 hover:bg-green-50 dark:hover:bg-zinc-700 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loading && !analysis ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-9 h-9 animate-spin text-[#1B6A31] dark:text-green-400 mb-3" />
                  <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
                    Analyzing {reportTitle}...
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Scanning totals, trends & anomalies
                  </p>
                </div>
              ) : analysis ? (
                <>
                  {analysis.aiNotice && (
                    <div className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-3.5 py-2">
                      {analysis.aiNotice}
                    </div>
                  )}

                  {/* Direct Answer to User's Question */}
                  {analysis.answer && (
                    <div className="p-4 rounded-2xl bg-[#FEFCE8] dark:bg-amber-950/30 border border-[#EAB308]/50">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#854D0E] dark:text-[#FACC15] mb-1.5">
                        <MessageSquare className="w-4 h-4" /> Answer
                      </div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-relaxed">
                        {analysis.answer}
                      </p>
                    </div>
                  )}

                  {/* Executive Summary */}
                  <div className="p-4 rounded-2xl bg-[#F0FAF2] dark:bg-emerald-950/30 border border-[#8CC63F]/40 dark:border-emerald-800/50">
                    <h4 className="text-sm font-black text-[#14532D] dark:text-emerald-300 mb-1">
                      {analysis.headline || 'Executive Summary'}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                      {analysis.summary}
                    </p>
                  </div>

                  {/* Highlights */}
                  {analysis.highlights?.length > 0 && (
                    <div className="p-4 rounded-2xl bg-white dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-700">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 mb-2.5">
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

                  {/* Anomalies / Alerts */}
                  {analysis.anomalies?.length > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-2.5">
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
                    <div className="p-4 rounded-2xl bg-white dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-700">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#CA8A04] dark:text-[#FACC15] mb-2.5">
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
                </>
              ) : null}
            </div>

            {/* Footer: Ask Follow-up Question */}
            <div className="p-4 bg-[#F8FAF8] dark:bg-zinc-950/70 border-t border-gray-200 dark:border-zinc-800 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setQuestion(q);
                      runAnalysis(q, language);
                    }}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-gray-300 hover:border-[#1B6A31] hover:text-[#1B6A31] dark:hover:text-green-400 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAskQuestion} className="flex items-center gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask AI about this report (English, සිංහල, or Singlish)..."
                  className="flex-1 bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 focus:border-[#1B6A31] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm outline-none dark:text-white"
                />
                <button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#1B6A31] hover:bg-[#14532D] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors shrink-0"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span className="hidden sm:inline">Ask</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
