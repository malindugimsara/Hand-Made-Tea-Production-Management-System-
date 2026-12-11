import React from 'react';
import { Snowflake, Trees } from 'lucide-react';
import { useChristmas } from '@/context/ChristmasContext';

// Precomputed deterministic snowflake specs (zero random re-renders, pure CSS animations)
const SNOWFLAKES = [
  { id: 1, left: '3%', size: 11, duration: '11s', delay: '-1s', drift: '22px', opacity: 0.72 },
  { id: 2, left: '9%', size: 15, duration: '14s', delay: '-6s', drift: '-18px', opacity: 0.65 },
  { id: 3, left: '15%', size: 10, duration: '10s', delay: '-3s', drift: '16px', opacity: 0.78 },
  { id: 4, left: '21%', size: 13, duration: '13s', delay: '-8s', drift: '-24px', opacity: 0.62 },
  { id: 5, left: '27%', size: 16, duration: '16s', delay: '-2s', drift: '20px', opacity: 0.58 },
  { id: 6, left: '33%', size: 11, duration: '11.5s', delay: '-9s', drift: '-14px', opacity: 0.74 },
  { id: 7, left: '39%', size: 14, duration: '15s', delay: '-4s', drift: '26px', opacity: 0.66 },
  { id: 8, left: '45%', size: 10, duration: '10.5s', delay: '-7s', drift: '-20px', opacity: 0.75 },
  { id: 9, left: '52%', size: 15, duration: '13.5s', delay: '-1.5s', drift: '18px', opacity: 0.64 },
  { id: 10, left: '58%', size: 12, duration: '12s', delay: '-10s', drift: '-16px', opacity: 0.7 },
  { id: 11, left: '64%', size: 16, duration: '15.5s', delay: '-5s', drift: '24px', opacity: 0.6 },
  { id: 12, left: '70%', size: 11, duration: '11s', delay: '-8.5s', drift: '-22px', opacity: 0.76 },
  { id: 13, left: '76%', size: 14, duration: '14.5s', delay: '-3.5s', drift: '16px', opacity: 0.65 },
  { id: 14, left: '82%', size: 10, duration: '10s', delay: '-6.5s', drift: '-18px', opacity: 0.72 },
  { id: 15, left: '88%', size: 15, duration: '13s', delay: '-2.5s', drift: '20px', opacity: 0.66 },
  { id: 16, left: '94%', size: 12, duration: '12.5s', delay: '-9.5s', drift: '-15px', opacity: 0.7 },
  { id: 17, left: '12%', size: 9, duration: '9.5s', delay: '-4.5s', drift: '14px', opacity: 0.6 },
  { id: 18, left: '48%', size: 9, duration: '9.8s', delay: '-11s', drift: '-12px', opacity: 0.58 },
  { id: 19, left: '79%', size: 10, duration: '11.2s', delay: '-0.8s', drift: '18px', opacity: 0.62 },
];

/**
 * Ultra-lightweight Pure-CSS Snowfall Overlay.
 * Renders only when global Christmas Mode is ON and user snowfall toggle is ON.
 */
export function SnowfallOverlay() {
  const { christmasMode, snowEnabled } = useChristmas();
  if (!christmasMode || !snowEnabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-[55]"
    >
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          className="xmas-snowflake text-[#7DD3FC] dark:text-[#E0F2FE] drop-shadow-[0_1px_2px_rgba(20,83,45,0.22)]"
          style={{
            left: flake.left,
            fontSize: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            '--flake-drift': flake.drift,
            '--flake-opacity': flake.opacity,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

/**
 * Minimal crisp Santa Hat SVG perched on the top-left corner of a logo container.
 */
export function SantaHatBadge({ className = '-top-2.5 -left-2.5 w-7 h-7' }) {
  const { christmasMode } = useChristmas();
  if (!christmasMode) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      className={`pointer-events-none absolute z-20 drop-shadow-sm -rotate-12 ${className}`}
    >
      {/* Red Hat Cone */}
      <path
        d="M8 31 C11 16, 22 8, 37 11 C31 15, 29 22, 33 30 Z"
        fill="#DC2626"
        stroke="#991B1B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Subtle Golden Highlight Accent */}
      <path
        d="M15 25 C17 17, 23 13, 30 13"
        stroke="#FDE047"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Fluffy White Pom-Pom */}
      <circle cx="38.5" cy="12" r="4.2" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
      {/* White Fur Brim */}
      <rect
        x="5"
        y="28"
        width="30"
        height="7.5"
        rx="3.75"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1"
      />
    </svg>
  );
}

const BULB_PALETTE = [
  { color: '#FACC15', glow: 'rgba(250, 204, 21, 0.85)' }, // Warm Gold
  { color: '#22C55E', glow: 'rgba(34, 197, 94, 0.8)' },   // Pine Green
  { color: '#EF4444', glow: 'rgba(239, 68, 68, 0.8)' },   // Festive Red
  { color: '#FDE047', glow: 'rgba(253, 224, 71, 0.85)' }, // Bright Gold
];

/**
 * Thin, delicate pure-CSS Christmas Fairy Lights strip.
 * Ideal for the top edge of sidebars, headers, or the login page.
 */
export function FairyLightsStrip({ count = 14, className = '' }) {
  const { christmasMode } = useChristmas();
  if (!christmasMode) return null;

  const bulbs = Array.from({ length: count }, (_, idx) => {
    const palette = BULB_PALETTE[idx % BULB_PALETTE.length];
    return {
      idx,
      color: palette.color,
      glow: palette.glow,
      duration: `${2.2 + (idx % 4) * 0.45}s`,
      delay: `${(idx % 5) * 0.35}s`,
      drop: idx % 2 === 0 ? 'mt-0.5' : 'mt-1.5',
    };
  });

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden select-none ${className}`}
    >
      <div className="relative w-full h-5 flex items-start justify-around px-2">
        {/* Delicate wire line */}
        <div className="absolute top-1 left-0 right-0 h-[1.5px] bg-[#14532D]/30 dark:bg-[#8CC63F]/30" />

        {bulbs.map((b) => (
          <div key={b.idx} className={`relative flex flex-col items-center ${b.drop}`}>
            {/* Tiny socket */}
            <span className="w-1.5 h-1 rounded-t-xs bg-[#14532D]/70 dark:bg-zinc-500" />
            {/* Glowing LED Bulb */}
            <span
              className="xmas-bulb block w-2 h-2.5 rounded-full"
              style={{
                backgroundColor: b.color,
                boxShadow: `0 0 8px 1.5px ${b.glow}`,
                animationDuration: b.duration,
                animationDelay: b.delay,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Compact ❄️ Snowfall Toggle Button for Top Bars (Login + Dashboards).
 * Only visible when global Christmas Mode is ON.
 */
export function SnowToggleButton({ compact = false, className = '' }) {
  const { christmasMode, snowEnabled, toggleSnowfall } = useChristmas();
  if (!christmasMode) return null;

  return (
    <button
      type="button"
      onClick={toggleSnowfall}
      title={snowEnabled ? 'Turn Off Snowfall' : 'Turn On Snowfall'}
      aria-label={snowEnabled ? 'Turn Off Snowfall' : 'Turn On Snowfall'}
      aria-pressed={snowEnabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition-all duration-200 cursor-pointer focus:outline-none ${
        compact ? 'p-2' : 'px-3 py-1.5 text-xs font-bold'
      } ${
        snowEnabled
          ? 'bg-[#FEFCE8] hover:bg-[#FEF08A] dark:bg-emerald-950/70 dark:hover:bg-emerald-900/70 border-[#EAB308]/60 text-[#14532D] dark:text-[#FEF08A] shadow-sm'
          : 'bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border-gray-200 dark:border-zinc-700 text-gray-400 dark:text-gray-500 opacity-75'
      } ${className}`}
    >
      <Snowflake
        size={compact ? 17 : 15}
        className={snowEnabled ? 'text-[#0284C7] dark:text-[#7DD3FC]' : 'text-gray-400'}
      />
      {!compact && <span>{snowEnabled ? 'Snow On' : 'Snow Off'}</span>}
    </button>
  );
}

/**
 * Tiny festive tree/snowflake micro-accent tucked cleanly at the top-right corner
 * of the sidebar brand card so the company name never truncates.
 */
export function SidebarChristmasAccent() {
  const { christmasMode } = useChristmas();
  if (!christmasMode) return null;

  return (
    <span
      title="Merry Christmas!"
      className="pointer-events-none absolute -top-2 right-2 z-20 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FEF9C3] dark:bg-emerald-950 border border-[#EAB308]/75 shadow-xs group-data-[collapsible=icon]:hidden"
    >
      <Trees size={10} className="text-[#1B6A31] dark:text-emerald-400" />
      <Snowflake size={9} className="text-[#CA8A04] dark:text-[#FDE047]" />
    </span>
  );
}
