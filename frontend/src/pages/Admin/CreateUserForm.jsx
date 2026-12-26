import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Shield,
  User,
  Key,
  CheckSquare,
  Eye,
  EyeOff,
  Leaf,
  Package,
  Store,
  Factory,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import api from '@/services/api';

// Available system sections and their corresponding page URLs
const SYSTEM_PERMISSIONS = [
  {
    id: 'handmade',
    label: 'Handmade Section (H/T Factory)',
    icon: Leaf,
    pages: [
      { id: '/green-leaf-form', label: 'G/L Record Entry' },
      { id: '/view-green-leaf', label: 'G/L View Records' },
      { id: '/loft-leaf-count', label: 'L/L Record Entry' },
      { id: '/view-loft-leaf', label: 'L/L View Records' },
      { id: '/summary-loft-leaf', label: 'L/L Weighted Average' },
      { id: '/simple-average', label: 'L/L Simple Average' },
      { id: '/dehydrator-record-form', label: 'D/L Record Entry' },
      { id: '/view-dehydrator-records', label: 'D/L View Records' },
      { id: '/raw-material-cost', label: 'Raw Material Cost' },
      { id: '/view-raw-material-cost', label: 'View RM Costs' },
      { id: '/production-summary', label: 'Production Summary' },
      { id: '/selling-details-table', label: 'Selling Details' },
      { id: '/cost-of-production', label: 'Cost of Production' },
      { id: '/transfer-out', label: 'Transfer Out' },
      { id: '/transfer-out-view', label: 'Transfer Out Records' },
    ],
  },
  {
    id: 'packing',
    label: 'Packing Section',
    icon: Package,
    pages: [
      { id: '/packing/local-record-entry', label: 'Local Record Entry' },
      { id: '/packing/local-record-view', label: 'Local Record View' },
      { id: '/packing/tea-center-record-entry', label: 'Tea Center Record Entry' },
      { id: '/packing/tea-center-record-view', label: 'Tea Center Record View' },
      { id: '/packing/product-issue-summary', label: 'Product-Issue Summary' },
      { id: '/packing/summary-reports', label: 'Stock Summary' },
      { id: '/packing/historical-stock', label: 'Historical Stock' },
      { id: '/packing/trans-in-entry', label: 'H/T - Trans In' },
      { id: '/packing/trans-in-factory-entry', label: 'Factory - Trans In' },
      { id: '/packing/trans-in-other', label: 'Other - Trans In' },
      { id: '/packing/trans-in-raw-material', label: 'Raw Material - Trans In' },
      { id: '/packing/trans-in-view', label: 'H/T - Trans In View' },
      { id: '/packing/trans-in-factory-view', label: 'Factory - Trans In View' },
      { id: '/packing/trans-in-view-other', label: 'Other - Trans In View' },
      { id: '/packing/trans-in-view-raw-material', label: 'Raw Material - Trans In View' },
      { id: '/packing/stock-adjustment-entry', label: 'Stock Adjustment Entry' },
      { id: '/packing/stock-adjustment-view', label: 'Stock Adjustment View' },
    ],
  },
  {
    id: 'localsale',
    label: 'Local Sale Section',
    icon: Store,
    pages: [
      { id: '/localsale/dailysummary', label: 'Enter Daily Summary' },
      { id: '/localsale/viewdailysummary', label: 'Daily Summary View' },
      { id: '/localsale/issuesummary', label: 'Enter Issue Summary' },
      { id: '/localsale/issuesummaryview', label: 'Issue Summary View' },
      { id: '/localsale/dailyextendedstock', label: 'Daily Extended Stock' },
      { id: '/localsale/monthlysummaryview', label: 'Month End Summary View' },
      { id: '/localsale/freeissuesummary', label: 'Free Issue Summary' },
      { id: '/localsale/balancereport', label: 'Balance Report' },
    ],
  },
  {
    id: 'factory',
    label: 'Factory Section',
    icon: Factory,
    pages: [
      { id: '/factory/dailyproduction', label: 'Enter Daily G/L' },
      { id: '/factory/view', label: 'View Daily G/L' },
      { id: '/factory/dispatchandreturn', label: 'Enter Dispatch & Return' },
      { id: '/factory/dispatchrecords', label: 'View Dispatch Records' },
      { id: '/factory/dispatchdashboard', label: 'Dispatch Dashboard' },
      { id: '/factory/labouroutput', label: 'Enter Labour Output' },
      { id: '/factory/labouroutputlist', label: 'View Labour Output' },
      { id: '/factory/factorypacking', label: 'Enter Packing Materials' },
      { id: '/factory/packingsummary', label: 'View Packing Summary' },
    ],
  },
  {
    id: 'manufacturer',
    label: 'Manufacturer Section',
    icon: ClipboardList,
    pages: [
      { id: '/manufacturer/bl-production/witherLeafForm', label: 'Enter Wither Leaf' },
      { id: '/manufacturer/bl-production/witherLeafSummary', label: 'Wither Leaf Summary' },
      { id: '/manufacturer/bl-production/dhoolRollingSection', label: 'Enter Dhool Rolling' },
      { id: '/manufacturer/bl-production/dhoolRollingSummary', label: 'Dhool Rolling Summary' },
      { id: '/manufacturer/bl-production/hydroMetersentry', label: 'Enter HydroMeter' },
      { id: '/manufacturer/bl-production/hydroMeterview', label: 'View HydroMeter' },
      { id: '/manufacturer/bl-production/firingSection', label: 'Enter Drier Section' },
      { id: '/manufacturer/bl-production/firingSectionSummary', label: 'View Drier Section' },
      { id: '/manufacturer/factory-loft-leaf', label: 'Enter L/L Count' },
      { id: '/manufacturer/view-factory-loft-leaf', label: 'View L/L Count' },
      { id: '/manufacturer/weekly-loft-leaf-summary', label: 'Weekly L/L Summary' },
      { id: '/manufacturer/collector-quality-difference', label: 'Collector L/L Summary' },
      { id: '/manufacturer/best-collector-count-chart', label: 'Best L/L Chart' },
      { id: '/manufacturer/simple-avg-factory-loft-leaf', label: 'Simple Average' },
      { id: '/manufacturer/weight-avg-factory-loft-leaf', label: 'Weight Average' },
      { id: '/manufacturer/green-leaf-monthly-ranking', label: 'G/L Ranking Report' },
      { id: '/manufacturer/green-leaf-monthly-report', label: 'G/L Quality Report' },
      { id: '/manufacturer/tc5report', label: 'TC5 Report' },
    ],
  },
];

const ROLE_OPTIONS = [
  {
    value: 'User',
    title: 'Standard User',
    description: 'Can create, view, and manage entries in assigned sections.',
  },
  {
    value: 'Viewer',
    title: 'Viewer (Read-Only)',
    description: 'Can only view and export reports in assigned sections.',
  },
  {
    value: 'Admin',
    title: 'System Admin',
    description: 'Full access to all operational sections and user settings.',
  },
];

export default function CreateUserForm({ onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(true);
  const [expandedSections, setExpandedSections] = useState({});

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'User',
    allowedPaths: [],
    allowedPages: [],
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleSelect = (roleValue) => {
    setFormData((prev) => ({
      ...prev,
      role: roleValue,
      allowedPaths: roleValue === 'Admin' || roleValue === 'Developer' ? [] : prev.allowedPaths,
      allowedPages: roleValue === 'Admin' || roleValue === 'Developer' ? [] : prev.allowedPages,
    }));
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password: pwd }));
    setShowPass(true);
  };

  const handlePathChange = (sectionId) => {
    const section = SYSTEM_PERMISSIONS.find((s) => s.id === sectionId);
    const sectionPageIds = section ? section.pages.map((p) => p.id) : [];

    setFormData((prev) => {
      const isSelected = prev.allowedPaths.includes(sectionId);
      if (isSelected) {
        return {
          ...prev,
          allowedPaths: prev.allowedPaths.filter((id) => id !== sectionId),
          allowedPages: prev.allowedPages.filter((pageId) => !sectionPageIds.includes(pageId)),
        };
      }
      setExpandedSections((exp) => ({ ...exp, [sectionId]: true }));
      return {
        ...prev,
        allowedPaths: [...prev.allowedPaths, sectionId],
        allowedPages: [...new Set([...prev.allowedPages, ...sectionPageIds])],
      };
    });
  };

  const handlePageChange = (pageId) => {
    setFormData((prev) => ({
      ...prev,
      allowedPages: prev.allowedPages.includes(pageId)
        ? prev.allowedPages.filter((id) => id !== pageId)
        : [...prev.allowedPages, pageId],
    }));
  };

  const handleSelectAllSections = () => {
    const allPaths = SYSTEM_PERMISSIONS.map((s) => s.id);
    const allPages = SYSTEM_PERMISSIONS.flatMap((s) => s.pages.map((p) => p.id));
    setFormData((prev) => ({
      ...prev,
      allowedPaths: allPaths,
      allowedPages: allPages,
    }));
  };

  const handleClearAllSections = () => {
    setFormData((prev) => ({
      ...prev,
      allowedPaths: [],
      allowedPages: [],
    }));
  };

  const toggleExpand = (sectionId) => {
    setExpandedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    if ((formData.role === 'User' || formData.role === 'Viewer') && formData.allowedPaths.length === 0) {
      toast.error('Please select at least one main section.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Creating new user...');

    try {
      const response = await api.post('/api/users/register', formData);
      const textResponse = await response.text();
      let data = {};
      try {
        data = textResponse ? JSON.parse(textResponse) : {};
      } catch {
        data = {};
      }

      if (response.ok) {
        toast.success(`User ${formData.username} created successfully!`, { id: toastId });
        setFormData({ username: '', password: '', role: 'User', allowedPaths: [], allowedPages: [] });
        if (onSuccess) onSuccess();
      } else {
        const errorMsg = data.message || data.error || 'Failed to create user.';
        toast.error(errorMsg, { id: toastId });
      }
    } catch {
      toast.error('Network error. Could not connect to server.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const needsPermissions = formData.role === 'User' || formData.role === 'Viewer';

  return (
    <div className="w-full font-sans space-y-6 animate-in fade-in duration-300">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF2] dark:bg-emerald-950/60 border border-[#8CC63F]/40 flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5 text-[#1B6A31] dark:text-green-400" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
              Create System User
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Set account credentials, choose a system role, and assign granular section permissions.
            </p>
          </div>
        </div>

        {/* Live Selection Counter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F0FAF2] dark:bg-emerald-950/40 border border-[#8CC63F]/40 text-xs font-bold text-[#14532D] dark:text-green-400">
            <Shield className="w-3.5 h-3.5" />
            Role: {formData.role}
          </span>
          {needsPermissions && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEFCE8] dark:bg-amber-950/30 border border-[#EAB308]/40 text-xs font-bold text-[#854D0E] dark:text-[#FACC15]">
              <CheckSquare className="w-3.5 h-3.5" />
              {formData.allowedPaths.length} Section{formData.allowedPaths.length === 1 ? '' : 's'} •{' '}
              {formData.allowedPages.length} Pages
            </span>
          )}
        </div>
      </div>

      {/* Main 2-Column Form Workspace */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Credentials + Role Selection + Submit */}
        <div className="xl:col-span-5 space-y-5">
          {/* Credentials Card */}
          <div className="bg-[#F8FAF8] dark:bg-zinc-950/60 p-5 sm:p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 flex items-center gap-2">
              <User className="w-4 h-4" /> Account Credentials
            </h4>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., kamal_officer"
                  className="w-full py-2.5 pl-10 pr-4 border border-gray-300 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-[#8CC63F] focus:border-[#1B6A31] outline-none bg-white dark:bg-zinc-900 text-sm font-medium text-gray-900 dark:text-gray-100 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B6A31] dark:text-green-400 hover:underline cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" /> Auto-generate
                </button>
              </div>
              <div className="relative">
                <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  placeholder="Min 6 characters"
                  className="w-full py-2.5 pl-10 pr-10 border border-gray-300 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-[#8CC63F] focus:border-[#1B6A31] outline-none bg-white dark:bg-zinc-900 text-sm font-medium text-gray-900 dark:text-gray-100 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                Minimum 6 characters required.
              </p>
            </div>
          </div>

          {/* System Role Card */}
          <div className="bg-[#F8FAF8] dark:bg-zinc-950/60 p-5 sm:p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 flex items-center gap-2">
              <Shield className="w-4 h-4" /> System Role
            </h4>

            <div className="space-y-2.5">
              {ROLE_OPTIONS.map((opt) => {
                const isSelected = formData.role === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleRoleSelect(opt.value)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-[#F0FAF2] dark:bg-emerald-950/40 border-[#1B6A31] dark:border-green-500 shadow-xs'
                        : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[#1B6A31] bg-[#1B6A31] text-white'
                          : 'border-gray-300 dark:border-zinc-600'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-gray-900 dark:text-white">
                        {opt.title}
                      </div>
                      <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                        {opt.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-6 text-white font-bold rounded-xl text-sm sm:text-base transition-all shadow-md flex justify-center items-center gap-2 cursor-pointer ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-[#14532D] to-[#1B6A31] hover:from-[#166534] hover:to-[#228B22] shadow-emerald-900/20'
            }`}
          >
            <UserPlus className="w-5 h-5 text-[#FACC15]" />
            <span>{loading ? 'Creating Account...' : 'Create User Account'}</span>
          </button>
        </div>

        {/* RIGHT COLUMN: Granular Section & Page Permissions */}
        <div className="xl:col-span-7">
          {needsPermissions ? (
            <div className="bg-white dark:bg-zinc-950/60 p-5 sm:p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-zinc-800">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#1B6A31] dark:text-green-400 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4" /> Assign System Permissions
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Select sections below and customize individual pages if needed.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllSections}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#F0FAF2] dark:bg-emerald-950/40 text-[#1B6A31] dark:text-green-400 border border-[#8CC63F]/40 hover:bg-green-100 dark:hover:bg-emerald-900/40 cursor-pointer transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllSections}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {SYSTEM_PERMISSIONS.map((section) => {
                  const SectionIcon = section.icon;
                  const isSectionChecked = formData.allowedPaths.includes(section.id);
                  const selectedPageCount = section.pages.filter((p) =>
                    formData.allowedPages.includes(p.id)
                  ).length;
                  const isExpanded = Boolean(expandedSections[section.id]);

                  return (
                    <div
                      key={section.id}
                      className={`rounded-xl border transition-all ${
                        isSectionChecked
                          ? 'bg-[#F0FAF2]/60 dark:bg-emerald-950/20 border-[#8CC63F]/60 dark:border-emerald-700/60'
                          : 'bg-[#F8FAF8] dark:bg-zinc-900 border-gray-200 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 p-3.5">
                        <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSectionChecked}
                            onChange={() => handlePathChange(section.id)}
                            className="w-4 h-4 accent-[#1B6A31] rounded cursor-pointer shrink-0"
                          />
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isSectionChecked
                                ? 'bg-[#1B6A31] text-[#FACC15]'
                                : 'bg-white dark:bg-zinc-800 text-gray-500 border border-gray-200 dark:border-zinc-700'
                            }`}
                          >
                            <SectionIcon className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">
                            {section.label}
                          </span>
                        </label>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              isSectionChecked
                                ? 'bg-white dark:bg-zinc-900 text-[#1B6A31] dark:text-green-400 border border-[#8CC63F]/40'
                                : 'bg-gray-200/70 dark:bg-zinc-800 text-gray-500 dark:text-gray-400'
                            }`}
                          >
                            {selectedPageCount}/{section.pages.length} pages
                          </span>

                          {isSectionChecked && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(section.id)}
                              className="p-1 rounded-lg hover:bg-white dark:hover:bg-zinc-800 text-gray-500 cursor-pointer"
                              aria-label="Toggle section pages"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {isSectionChecked && isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#8CC63F]/25 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 animate-in fade-in slide-in-from-top-1">
                          {section.pages.map((page) => (
                            <label
                              key={page.id}
                              className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-gray-200/70 dark:border-zinc-800 hover:border-[#1B6A31]/50 cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={formData.allowedPages.includes(page.id)}
                                onChange={() => handlePageChange(page.id)}
                                className="w-3.5 h-3.5 accent-[#1B6A31] rounded cursor-pointer shrink-0"
                              />
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">
                                {page.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-[#F0FAF2] to-[#FEFCE8]/70 dark:from-emerald-950/30 dark:to-zinc-900 p-6 sm:p-8 rounded-2xl border border-[#8CC63F]/50 dark:border-emerald-800/50 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#14532D] text-[#FACC15] flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-black text-[#14532D] dark:text-emerald-300">
                  Full System Administrator Privileges
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  Admin accounts automatically receive unrestricted access across all factory modules — no manual section checkboxes are required.
                </p>
              </div>
              <ul className="space-y-2 pt-2 text-xs sm:text-sm font-semibold text-[#1B6A31] dark:text-green-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> Full access to H/T Factory, Packing, Factory, Local Sale & Manufacturing
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> Manage system users, edit permissions & delete records
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#CA8A04]" /> Access to Admin AI Report Analyzer
                </li>
              </ul>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
