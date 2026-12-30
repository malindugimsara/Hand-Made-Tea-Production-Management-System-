import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Loader2,
  User,
  LockKeyhole,
  Eye,
  EyeOff,
  Leaf,
  Package,
  Factory,
  Settings,
  LayoutDashboard,
  Store,
  ClipboardList,
  ArrowRight,
  LogOut,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/services/api';
import modernTeaFactoryImg from '@/assets/modern-tea-factory.png';
import { useChristmas } from '@/context/ChristmasContext';
import {
  SantaHatBadge,
  SnowToggleButton,
} from '@/components/christmas/ChristmasEffects';
import { applyPreferredThemeOnLogin } from '@/components/DefaultThemeSelector';
import NewYear2027Splash, { isJanuary2027LK } from '@/components/NewYear2027Splash';

// ─────────────────────────────────────────────────────────────
// SECTION ORDER & METADATA — Strict Green & Yellow Palette Only
// ─────────────────────────────────────────────────────────────
const SECTION_ORDER = [
  'handmade',
  'packing',
  'factory',
  'localSale',
  'manufacturer',
  'admin',
  'developer',
];

const SECTION_META = {
  handmade: {
    title: 'H/T Factory Section',
    subtitle: 'Handmade tea production',
    icon: Leaf,
    iconBg: '#ECFCCB',
    iconColor: '#1B6A31',
  },
  packing: {
    title: 'Packing Section',
    subtitle: 'Stock, grading & dispatch',
    icon: Package,
    iconBg: '#FEF9C3',
    iconColor: '#1B6A31',
  },
  factory: {
    title: 'Factory Section',
    subtitle: 'Factory balance & operations',
    icon: Factory,
    iconBg: '#DCFCE7',
    iconColor: '#14532D',
  },
  localSale: {
    title: 'Local Sale Section',
    subtitle: 'Daily issues & local sales',
    icon: Store,
    iconBg: '#FEF08A',
    iconColor: '#854D0E',
  },
  manufacturer: {
    title: 'Manufacturing Section',
    subtitle: 'BL, TC5 & loft leaf reports',
    icon: ClipboardList,
    iconBg: '#D9F99D',
    iconColor: '#365314',
  },
  admin: {
    title: 'Admin Section',
    subtitle: 'Users, roles & permissions',
    icon: Settings,
    iconBg: '#FEF9C3',
    iconColor: '#14532D',
  },
  developer: {
    title: 'Developer Section',
    subtitle: 'Logs, backups & updates',
    icon: LayoutDashboard,
    iconBg: '#DCFCE7',
    iconColor: '#166534',
  },
};

const ROUTE_MAP = {
  handmade: '/dashboard',
  packing: '/packing',
  factory: '/factory',
  localSale: '/localsale',
  manufacturer: '/manufacturer',
  admin: '/admin/settings',
  developer: '/developer-section',
};

// Lightweight GPU-only Framer Motion variants (transform & opacity only)
const cardVariants = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -12,
    scale: 0.97,
    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
  },
};

const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.06,
    },
  },
};

const listItemVariants = {
  hidden: { opacity: 0, y: 14, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─────────────────────────────────────────────────────────────
// Sweeping Green & Yellow Organic Waves (Reference Inspired)
// ─────────────────────────────────────────────────────────────
function GreenYellowWaves() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Subtle pale yellow-green sunlight glow in top corners */}
      <div
        className="absolute -top-28 -right-24 w-[420px] h-[420px] rounded-full opacity-55"
        style={{
          background: 'radial-gradient(circle, rgba(254, 249, 195, 0.95) 0%, rgba(255,255,255,0) 70%)',
        }}
      />
      <div
        className="absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full opacity-45"
        style={{
          background: 'radial-gradient(circle, rgba(220, 252, 231, 0.85) 0%, rgba(255,255,255,0) 70%)',
        }}
      />

      {/* Sweeping diagonal organic green & yellow wave ribbons from bottom-left */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer sweeping soft green wave */}
        <path
          d="M-40 285 C155 370, 350 385, 535 480 C705 570, 825 710, 965 920 L-40 920 Z"
          fill="#DCFCE7"
          fillOpacity="0.6"
        />
        {/* Dynamic accent lime-green crest ribbon */}
        <path
          d="M65 320 C240 385, 415 415, 575 505 C720 588, 835 720, 935 920"
          stroke="#8CC63F"
          strokeWidth="10"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        {/* Secondary rich forest green wave curve */}
        <path
          d="M-30 375 C175 450, 375 465, 540 555 C695 640, 795 755, 885 920 L-30 920 Z"
          fill="#1B6A31"
          fillOpacity="0.12"
        />
        {/* Warm yellow flowing contour accent */}
        <path
          d="M-20 435 C190 500, 385 515, 555 605 C690 676, 775 775, 845 920"
          stroke="#FACC15"
          strokeWidth="6"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        {/* Subtle bottom-right pale yellow curve */}
        <path
          d="M950 905 C1090 855, 1270 865, 1460 815 L1460 915 Z"
          fill="#FEF9C3"
          fillOpacity="0.65"
        />
      </svg>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { christmasMode, newYearMode, isSeasonalActive } = useChristmas();

  const savedUsername = localStorage.getItem('rememberedUsername') || '';
  const [username, setUsername] = useState(location.state?.username || savedUsername);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(savedUsername));
  const [isLoading, setIsLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errorField, setErrorField] = useState(null);

  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const [loginStep, setLoginStep] = useState('login'); // 'login' | 'select' | 'success'
  const [allowedSystems, setAllowedSystems] = useState([]);
  const [selectedSystem, setSelectedSystem] = useState('handmade');
  const [loggedInUser, setLoggedInUser] = useState({ name: '', role: '' });
  const [nySplashTarget, setNySplashTarget] = useState(null);
  const [canShowNySplash, setCanShowNySplash] = useState(false);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    if (location.state?.username) {
      setUsername(location.state.username);
    }
  }, [location.state?.username]);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!username.trim() || !password) {
      setErrorField(!username.trim() ? 'username' : 'password');
      toast.error('Please enter both username and password.', { id: 'login-error' });
      return;
    }

    setErrorField(null);
    setIsLoading(true);

    try {
      const res = await api.post('/api/auth/login', { username: username.trim(), password }, { skipAuth: true });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }

      if (res.ok) {
        const userRole = data.role || 'User';
        let allowed = [];

        // 1. Identify Allowed Paths dynamically based on Role
        if (userRole === 'Admin') {
          allowed = ['handmade', 'packing', 'factory', 'localSale', 'manufacturer', 'admin'];
        } else if (userRole.toLowerCase() === 'developer') {
          allowed = ['handmade', 'packing', 'factory', 'localSale', 'manufacturer', 'admin', 'developer'];
        } else {
          const paths = data.allowedPaths || [];
          allowed = paths.map((path) => {
            if (path === 'localsale') return 'localSale';
            if (path === 'manufacturer') return 'manufacturer';
            return path;
          });
        }

        // Sort allowed sections into the exact canonical order
        allowed = [...new Set(allowed)].sort((a, b) => {
          const idxA = SECTION_ORDER.indexOf(a);
          const idxB = SECTION_ORDER.indexOf(b);
          return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
        });

        if (allowed.length === 0) {
          toast.error('Access Denied: You do not have permission to access any sections.');
          setIsLoading(false);
          return;
        }

        // Remember username preference
        if (rememberMe) {
          localStorage.setItem('rememberedUsername', username.trim());
        } else {
          localStorage.removeItem('rememberedUsername');
        }

        // 2. Save auth details and allowedPaths locally
        localStorage.setItem('token', data.token);
        localStorage.setItem('userRole', data.role);
        localStorage.setItem('username', data.username);
        localStorage.setItem('allowedPaths', JSON.stringify(allowed));
        localStorage.setItem('allowedPages', JSON.stringify(data.allowedPages || []));
        applyPreferredThemeOnLogin();

        const displayName = data.username || username.trim();
        setLoggedInUser({ name: displayName, role: userRole });

        const isNyPreview = new URLSearchParams(location.search).get('previewNewYear') === '1';
        const localSeenKey = `ums_ny2027_seen_${displayName.toLowerCase()}`;
        const eligibleNySplash =
          isNyPreview ||
          (isJanuary2027LK() &&
            !data.seenNewYear2027 &&
            !localStorage.getItem(localSeenKey));
        setCanShowNySplash(eligibleNySplash);

        if (christmasMode) {
          toast(`🎄 Merry Christmas ${displayName}!`, {
            id: 'xmas-welcome',
            duration: 4000,
            style: {
              background: 'linear-gradient(90deg, #14532D 0%, #1B6A31 100%)',
              color: '#FEF9C3',
              fontWeight: 700,
              border: '1px solid rgba(250, 204, 21, 0.7)',
              boxShadow: '0 12px 28px -8px rgba(20, 83, 45, 0.45)',
            },
          });
        } else if (newYearMode) {
          toast(`🎉 Happy New Year 2027, ${displayName}!`, {
            id: 'ny2027-welcome',
            duration: 4500,
            style: {
              background: 'linear-gradient(90deg, #14532D 0%, #1B6A31 100%)',
              color: '#FEF08A',
              fontWeight: 700,
              border: '1px solid rgba(250, 204, 21, 0.85)',
              boxShadow: '0 12px 28px -8px rgba(20, 83, 45, 0.48)',
            },
          });
        }

        const triggerNySplashOrNavigate = (targetSystem, delayMs) => {
          if (eligibleNySplash) {
            if (!isNyPreview) {
              try {
                localStorage.setItem(localSeenKey, 'true');
              } catch {
                // ignore storage errors
              }
              api.put('/api/auth/new-year-seen').catch(() => {});
            }
            setCanShowNySplash(false);
            setNySplashTarget(targetSystem);
          } else {
            setLoginStep('success');
            setTimeout(() => navigate(ROUTE_MAP[targetSystem]), delayMs);
          }
        };

        // 3. Navigate appropriately
        if (allowed.length === 1) {
          const target = allowed[0];
          setSelectedSystem(target);
          localStorage.setItem('activeSystem', target);
          triggerNySplashOrNavigate(target, 1000);
        } else {
          setAllowedSystems(allowed);
          setLoginStep('select');
        }
        setIsLoading(false);
      } else {
        const msg = data.message || data.error || 'Incorrect username or password.';
        const failedField =
          data.field ||
          (/username/i.test(msg) ? 'username' : /password/i.test(msg) ? 'password' : null);

        setErrorField(failedField);
        toast.error(msg, {
          id: 'login-error',
        });

        if (failedField === 'username') {
          usernameRef.current?.focus();
          usernameRef.current?.select();
        } else if (failedField === 'password') {
          setPassword('');
          passwordRef.current?.focus();
        } else {
          setPassword('');
        }
        setIsLoading(false);
      }
    } catch {
      toast.error('Network error. Cannot reach the server.');
      setIsLoading(false);
    }
  };

  const handleSystemSelection = (system) => {
    setSelectedSystem(system);
    localStorage.setItem('activeSystem', system);
    if (canShowNySplash) {
      const isNyPreview = new URLSearchParams(location.search).get('previewNewYear') === '1';
      if (!isNyPreview) {
        const displayName = loggedInUser.name || localStorage.getItem('username') || 'user';
        try {
          localStorage.setItem(`ums_ny2027_seen_${displayName.toLowerCase()}`, 'true');
        } catch {
          // ignore storage errors
        }
        api.put('/api/auth/new-year-seen').catch(() => {});
      }
      setCanShowNySplash(false);
      setNySplashTarget(system);
    } else {
      setLoginStep('success');
      setTimeout(() => navigate(ROUTE_MAP[system]), 950);
    }
  };

  const handleSwitchAccount = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    localStorage.removeItem('allowedPaths');
    localStorage.removeItem('allowedPages');
    localStorage.removeItem('activeSystem');
    setPassword('');
    setAllowedSystems([]);
    setLoginStep('login');
  };

  const selectedMeta = SECTION_META[selectedSystem] || SECTION_META.factory;
  const useTwoCols = allowedSystems.length >= 4;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-white font-sans flex flex-col justify-between selection:bg-[#FDE047] selection:text-[#14532D]">
      {/* Sweeping Green & Yellow Organic Wave Layer */}
      <GreenYellowWaves />

      {/* Bottom-Left Modern Tea Factory Illustration (transparent PNG, seamless over waves) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed bottom-0 left-0 z-10 w-[85vw] sm:w-[68vw] md:w-[58vw] lg:w-[55vw] xl:w-[53vw] max-w-[780px] select-none"
      >
        <img
          src={modernTeaFactoryImg}
          alt="Modern Tea Factory Illustration"
          className="w-full h-auto block object-contain object-left-bottom"
          draggable={false}
        />
      </motion.div>

      {/* ════ TOP-LEFT BRANDING BAR (Company Logo + System Name) ════ */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-full px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14 lg:pt-8 flex items-center justify-between"
      >
        <div className="flex items-center gap-4 sm:gap-5">
          <div
            className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-white/95 border shadow-[0_8px_24px_-6px_rgba(27,106,49,0.22)] flex items-center justify-center p-2 shrink-0 ${
              isSeasonalActive ? 'border-[#EAB308]/70 xmas-gold-sparkle' : 'border-[#DCFCE7]'
            }`}
          >
            <SantaHatBadge className="-top-3.5 -left-3.5 w-9 h-9 sm:w-10 sm:h-10" />
            <img
              src="/logo.png"
              alt="Athukorala Group Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight text-[#14532D] leading-tight">
              ATHUKORALA GROUP
            </h1>
            <div className="flex items-center gap-2.5 mt-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#EAB308]" />
              <p className="text-xs sm:text-sm font-bold tracking-[0.18em] uppercase text-[#1B6A31]">
                Unified Management System
              </p>
            </div>
          </div>
        </div>

        {/* Right Header Controls: Snowfall Toggle (when Christmas Mode is ON) + Portal Pill */}
        <div className="flex items-center gap-2.5">
          <SnowToggleButton />
          <div className="hidden xl:flex items-center gap-2 bg-[#FEFCE8]/90 border border-[#FEF08A] rounded-full px-4 py-1.5 shadow-sm">
            <Leaf className="w-4 h-4 text-[#1B6A31]" />
            <span className="text-xs font-bold text-[#14532D]">
              {christmasMode
                ? '🎄 Season’s Greetings • Tea Portal'
                : newYearMode
                ? '✨ Happy New Year 2027 • Tea Portal'
                : 'Modern Tea Operations Portal'}
            </span>
          </div>
        </div>
      </motion.header>

      {/* ════ MAIN CONTENT AREA — Right-Aligned Green Card ════ */}
      <main className="relative z-20 flex-1 w-full flex items-center justify-center lg:justify-end px-4 sm:px-8 lg:pr-16 xl:pr-28 py-8 lg:py-6">
        <AnimatePresence mode="wait">
          {/* ─── STEP 1: LOGIN CARD ─── */}
          {loginStep === 'login' && (
            <motion.section
              key="login-card"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-[460px] rounded-[2rem] p-7 sm:p-9 relative overflow-hidden border border-[#8CC63F]/45 shadow-[0_24px_60px_-15px_rgba(20,83,45,0.38)] backdrop-blur-[6px]"
              style={{
                background:
                  'linear-gradient(150deg, rgba(44, 149, 73, 0.96) 0%, rgba(21, 97, 43, 0.94) 55%, rgba(4, 22, 11, 0.91) 100%)',
              }}
            >
              {/* Soft inner top-right warm yellow-lime glow */}
              <div
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(255, 214, 10, 0.2) 0%, transparent 70%)',
                }}
              />

              {/* Authenticating Overlay */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 bg-[#14532D]/80 backdrop-blur-xs rounded-[2rem] flex flex-col items-center justify-center z-50"
                >
                  <div className="w-14 h-14 rounded-full bg-[#FACC15] shadow-md flex items-center justify-center mb-3">
                    <Loader2 className="w-7 h-7 animate-spin text-[#14532D]" />
                  </div>
                  <span className="font-extrabold text-sm tracking-wide text-[#FEF08A]">
                    Signing you in...
                  </span>
                </motion.div>
              )}

              {/* Card Header — Logo + System Title */}
              <div className="relative z-10 mb-7">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center p-1.5 shrink-0">
                    <img
                      src="/logo.png"
                      alt="Company Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-[#FEF08A]/30 text-[11px] font-extrabold uppercase tracking-wider text-[#FEF08A]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
                    Athukorala Group
                  </span>
                </div>

                <h2 className="text-xl sm:text-[1.5rem] font-black tracking-tight text-white leading-snug sm:whitespace-nowrap">
                  Unified Management System
                </h2>
                <p className="text-xs sm:text-[13px] font-semibold text-[#FEF9C3]/90 mt-1.5 leading-relaxed">
                  Welcome back! Please enter your username and password.
                </p>
              </div>

              {/* Login Form — Frosted Dark-Green Glass Inputs + Golden Yellow Pill Button */}
              <form className="space-y-4 relative z-10" onSubmit={handleLogin}>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 z-10 w-[18px] h-[18px] text-[#FACC15]" />
                  <input
                    ref={usernameRef}
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorField === 'username') setErrorField(null);
                    }}
                    placeholder="Username"
                    autoComplete="username"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        passwordRef.current?.focus();
                      }
                    }}
                    className={`ums-glass-input w-full py-3.5 pl-11 pr-4 bg-[#0D3B1E]/55 hover:bg-[#0D3B1E]/68 focus:bg-[#0D3B1E]/75 backdrop-blur-sm text-white placeholder:text-[#FEF9C3]/65 caret-[#FACC15] rounded-full text-sm font-semibold shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] border focus:outline-none focus:ring-4 transition-all duration-200 ${
                      errorField === 'username'
                        ? 'border-red-400 ring-4 ring-red-400/40 focus:ring-red-400/50'
                        : 'border-[#FEF08A]/35 focus:border-[#FACC15] focus:ring-[#FDE047]/30'
                    }`}
                  />
                </div>

                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 z-10 w-[18px] h-[18px] text-[#FACC15]" />
                  <input
                    ref={passwordRef}
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorField === 'password') setErrorField(null);
                    }}
                    placeholder="Password"
                    autoComplete="current-password"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleLogin();
                      }
                    }}
                    className={`ums-glass-input w-full py-3.5 pl-11 pr-12 bg-[#0D3B1E]/55 hover:bg-[#0D3B1E]/68 focus:bg-[#0D3B1E]/75 backdrop-blur-sm text-white placeholder:text-[#FEF9C3]/65 caret-[#FACC15] rounded-full text-sm font-semibold shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] border focus:outline-none focus:ring-4 transition-all duration-200 ${
                      errorField === 'password'
                        ? 'border-red-400 ring-4 ring-red-400/40 focus:ring-red-400/50'
                        : 'border-[#FEF08A]/35 focus:border-[#FACC15] focus:ring-[#FDE047]/30'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((prev) => !prev)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-[#FEF08A]/85 hover:text-[#FACC15] transition-colors cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>

                {/* Remember Me Row */}
                <div className="flex items-center px-1 pt-0.5 text-xs font-bold text-[#FEF9C3]">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberMe}
                      onClick={() => setRememberMe((prev) => !prev)}
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                        rememberMe
                          ? 'bg-[#FACC15] border-[#FACC15] text-[#14532D]'
                          : 'bg-white/15 border-[#FEF08A]/70 text-transparent'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                    </button>
                    <span>Remember me</span>
                  </label>
                </div>

                {/* Primary Pill Button — Warm Golden Yellow */}
                <motion.button
                  whileHover={{ scale: 1.015, y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 mt-3 rounded-full font-extrabold text-sm sm:text-base tracking-wide text-[#14532D] shadow-[0_12px_26px_-8px_rgba(0,0,0,0.32)] cursor-pointer transition-all duration-200 disabled:opacity-70 flex items-center justify-center gap-2"
                  style={{
                    background: 'linear-gradient(90deg, #FACC15 0%, #FDE047 100%)',
                  }}
                >
                  <span>Login</span>
                  <ArrowRight className="w-4 h-4 text-[#14532D]" />
                </motion.button>
              </form>
            </motion.section>
          )}

          {/* ─── STEP 2: SECTION SELECTION (Lightweight Staggered Animation) ─── */}
          {loginStep === 'select' && (
            <motion.section
              key="select-card"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className={`w-full ${
                useTwoCols ? 'max-w-[660px]' : 'max-w-[460px]'
              } rounded-[2rem] p-6 sm:p-7 relative overflow-hidden border border-[#8CC63F]/45 shadow-[0_24px_60px_-15px_rgba(20,83,45,0.38)] backdrop-blur-[6px]`}
              style={{
                background:
                  'linear-gradient(150deg, rgba(27, 106, 49, 0.96) 0%, rgba(22, 92, 42, 0.94) 55%, rgba(20, 83, 45, 0.91) 100%)',
              }}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-5 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center p-1.5 shrink-0">
                    <img
                      src="/logo.png"
                      alt="Company Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse" />
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FEF08A]">
                        {loggedInUser.name || 'Signed In'} • {loggedInUser.role || 'User'}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white leading-tight mt-0.5">
                      Select Workspace
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  title="Switch account"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 hover:bg-[#FACC15] text-[#FEF9C3] hover:text-[#14532D] text-xs font-bold transition-colors duration-200 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>

              <p className="text-xs font-semibold text-[#FEF9C3]/90 mb-4 relative z-10">
                Unified Management System — Choose a section to continue:
              </p>

              {/* Lightweight Staggered Animated Section Grid */}
              <motion.div
                variants={listContainerVariants}
                initial="hidden"
                animate="visible"
                className={`grid gap-3 relative z-10 ${
                  useTwoCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {allowedSystems.map((sysKey) => {
                  const meta = SECTION_META[sysKey];
                  if (!meta) return null;
                  const IconComponent = meta.icon;

                  return (
                    <motion.button
                      key={sysKey}
                      type="button"
                      variants={listItemVariants}
                      whileHover={{ y: -3, scale: 1.015 }}
                      whileTap={{ scale: 0.975 }}
                      onClick={() => handleSystemSelection(sysKey)}
                      className="group relative flex items-center gap-3 p-3.5 rounded-2xl bg-white hover:bg-[#FEFCE8] border-2 border-transparent hover:border-[#FACC15] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.2)] text-left transition-colors duration-200 cursor-pointer overflow-hidden"
                    >
                      {/* Subtle left accent bar on hover */}
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#FACC15] scale-y-0 group-hover:scale-y-100 transition-transform duration-200 origin-center" />

                      {/* Icon Container */}
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                        style={{ backgroundColor: meta.iconBg, color: meta.iconColor }}
                      >
                        <IconComponent className="w-5 h-5" />
                      </div>

                      {/* Labels */}
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-[13.5px] sm:text-[14px] text-[#14532D] leading-snug">
                          {meta.title}
                        </div>
                        <div className="text-[11px] font-semibold text-[#1B6A31]/80 leading-tight mt-0.5">
                          {meta.subtitle}
                        </div>
                      </div>

                      {/* Arrow Glide */}
                      <div className="w-6 h-6 rounded-full bg-[#F0FAF2] group-hover:bg-[#1B6A31] flex items-center justify-center shrink-0 transition-colors duration-200">
                        <ArrowRight className="w-3.5 h-3.5 text-[#1B6A31] group-hover:text-[#FDE047] transition-transform duration-200 group-hover:translate-x-0.5" />
                      </div>
                    </motion.button>
                  );
                })}
              </motion.div>
            </motion.section>
          )}

          {/* ─── STEP 3: LIGHTWEIGHT SUCCESS TRANSITION ─── */}
          {loginStep === 'success' && (
            <motion.section
              key="success-card"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-[420px] min-h-[340px] rounded-[2rem] p-8 sm:p-10 flex flex-col items-center justify-center text-center relative overflow-hidden border border-[#8CC63F]/45 shadow-[0_24px_60px_-15px_rgba(20,83,45,0.38)] backdrop-blur-[6px]"
              style={{
                background:
                  'linear-gradient(150deg, rgba(27, 106, 49, 0.96) 0%, rgba(20, 83, 45, 0.93) 100%)',
              }}
            >
              {/* Animated Golden Yellow Check Circle */}
              <div className="relative mb-6 flex items-center justify-center">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.6 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute w-20 h-20 rounded-full bg-[#FDE047]/45"
                />
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-20 h-20 rounded-full bg-[#FACC15] shadow-lg flex items-center justify-center"
                >
                  <svg className="w-10 h-10 text-[#14532D]" viewBox="0 0 24 24" fill="none">
                    <motion.path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.42, delay: 0.12, ease: 'easeOut' }}
                    />
                  </svg>
                </motion.div>
              </div>

              <motion.h2
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.15 }}
                className="text-2xl font-black text-white"
              >
                Access Granted
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.25 }}
                className="text-sm font-bold text-[#FEF08A] mt-1.5"
              >
                Opening {selectedMeta.title}...
              </motion.p>

              {/* Lightweight progress bar */}
              <div className="w-44 h-1.5 rounded-full bg-white/25 overflow-hidden mt-6">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full origin-left rounded-full bg-[#FACC15]"
                />
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Subtle Footer Credit on Desktop Bottom-Right */}
      <footer className="relative z-20 w-full px-6 pb-4 flex justify-center lg:justify-end">
        <p className="text-[11px] font-bold text-[#1B6A31]/75 bg-white/80 backdrop-blur-xs px-3 py-1 rounded-full">
          © {new Date().getFullYear()} Athukorala Group • Unified Management System
        </p>
      </footer>

      {nySplashTarget && (
        <NewYear2027Splash
          username={loggedInUser.name || 'Team Member'}
          sectionTitle={(SECTION_META[nySplashTarget] || SECTION_META.factory).title}
          durationMs={10000}
          onComplete={() => navigate(ROUTE_MAP[nySplashTarget])}
        />
      )}
    </div>
  );
}
