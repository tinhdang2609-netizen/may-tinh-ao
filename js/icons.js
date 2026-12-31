// Rich Full-Color OS App Icons, High-Res Vector Wallpapers, and Crisp UI Stroke Icons

import { escHtml } from './utils.js';

// ============================================================================
// 6 HIGH-RESOLUTION VECTOR WALLPAPERS (CRISP AT ANY RESOLUTION, ZERO EXTERNAL CDN)
// ============================================================================
function svgUrl(svg) {
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}")`;
}

export const WALLPAPERS = [
  {
    id: 'win11bloom',
    label: 'Windows 11 Bloom (Xanh Fluent)',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="w11Bg" cx="50%" cy="52%" r="70%">
          <stop offset="0%" stop-color="#0d2b6b"/>
          <stop offset="52%" stop-color="#071636"/>
          <stop offset="100%" stop-color="#030816"/>
        </radialGradient>
        <linearGradient id="w11P1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="45%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#1e3a8a" stop-opacity="0.75"/>
        </linearGradient>
        <linearGradient id="w11P2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.96"/>
          <stop offset="50%" stop-color="#0284c7" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#172554" stop-opacity="0.6"/>
        </linearGradient>
        <linearGradient id="w11P3" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#1d4ed8" stop-opacity="0.92"/>
          <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.92"/>
        </linearGradient>
        <filter id="w11Soft" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="16"/></filter>
      </defs>
      <rect width="1920" height="1080" fill="url(#w11Bg)"/>
      <ellipse cx="960" cy="540" rx="540" ry="340" fill="#1d4ed8" opacity="0.28" filter="url(#w11Soft)"/>
      <path d="M510 660 C520 340 820 190 1120 270 C1380 340 1470 590 1260 760 C1040 930 500 880 510 660 Z" fill="url(#w11P1)" opacity="0.88"/>
      <path d="M620 710 C670 390 1040 250 1350 400 C1520 485 1510 730 1230 830 C920 940 580 870 620 710 Z" fill="url(#w11P2)" opacity="0.92"/>
      <path d="M740 620 C840 390 1160 350 1390 500 C1230 470 980 520 820 720 C755 685 725 655 740 620 Z" fill="url(#w11P3)" opacity="0.86"/>
      <path d="M580 540 C740 430 960 440 1140 590 C970 560 780 610 650 720 C595 660 555 585 580 540 Z" fill="#93c5fd" opacity="0.34"/>
    </svg>`)
  },
  {
    id: 'sequoia',
    label: 'macOS Sequoia (Hoàng hôn)',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sqSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#0b1332"/>
          <stop offset="32%" stop-color="#1e2b58"/>
          <stop offset="58%" stop-color="#6b305c"/>
          <stop offset="80%" stop-color="#c95b42"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
        <radialGradient id="sqSun" cx="62%" cy="62%" r="45%">
          <stop offset="0%" stop-color="#fde68a" stop-opacity="0.92"/>
          <stop offset="38%" stop-color="#fb923c" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="#fb923c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="sqMist" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fed7aa" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
        </linearGradient>
        <filter id="sqB" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="18"/></filter>
      </defs>
      <rect width="1920" height="1080" fill="url(#sqSky)"/>
      <rect width="1920" height="1080" fill="url(#sqSun)"/>
      <circle cx="290" cy="140" r="1.8" fill="#fff" opacity="0.7"/><circle cx="620" cy="95" r="1.5" fill="#fff" opacity="0.55"/>
      <circle cx="1140" cy="120" r="2" fill="#fff" opacity="0.7"/><circle cx="1560" cy="160" r="1.6" fill="#fff" opacity="0.6"/>
      <path d="M0 640 L260 470 L530 590 L860 390 L1180 560 L1520 420 L1920 580 L1920 1080 L0 1080 Z" fill="#2d1e42" opacity="0.72"/>
      <ellipse cx="960" cy="690" rx="920" ry="110" fill="url(#sqMist)" filter="url(#sqB)"/>
      <path d="M0 740 L340 570 L680 710 L1060 510 L1440 680 L1760 540 L1920 630 L1920 1080 L0 1080 Z" fill="#171730" opacity="0.92"/>
      <path d="M0 870 L420 720 L890 840 L1380 680 L1920 810 L1920 1080 L0 1080 Z" fill="#090b18"/>
    </svg>`)
  },
  {
    id: 'monterey',
    label: 'macOS Monterey (Lụa tím)',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="mBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#09061a"/>
          <stop offset="50%" stop-color="#1e1042"/>
          <stop offset="100%" stop-color="#0b0820"/>
        </linearGradient>
        <linearGradient id="m1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e879f9" stop-opacity="0.85"/>
          <stop offset="55%" stop-color="#9333ea" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#312e81" stop-opacity="0.4"/>
        </linearGradient>
        <linearGradient id="m2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f472b6" stop-opacity="0.75"/>
          <stop offset="55%" stop-color="#6366f1" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.3"/>
        </linearGradient>
        <filter id="mBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="20"/></filter>
      </defs>
      <rect width="1920" height="1080" fill="url(#mBg)"/>
      <path d="M-120 760 C340 280 780 860 1280 340 C1580 40 1820 260 2060 160 L2060 1080 L-120 1080 Z" fill="url(#m1)" filter="url(#mBlur)"/>
      <path d="M-100 880 C440 440 940 940 1440 460 C1720 210 1860 360 2040 310 L2040 1080 L-100 1080 Z" fill="url(#m2)"/>
      <path d="M-80 980 C520 680 1020 1010 1620 620 C1780 510 1900 570 2020 540 L2020 1080 L-80 1080 Z" fill="#0d0724" opacity="0.88"/>
    </svg>`)
  },
  {
    id: 'ventura',
    label: 'macOS Ventura (Sóng Xanh Vàng)',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="vBg" cx="50%" cy="45%" r="72%">
          <stop offset="0%" stop-color="#0d3b66"/>
          <stop offset="60%" stop-color="#071b36"/>
          <stop offset="100%" stop-color="#040b18"/>
        </radialGradient>
        <linearGradient id="vOrb1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24"/>
          <stop offset="55%" stop-color="#f97316"/>
          <stop offset="100%" stop-color="#be123c" stop-opacity="0.85"/>
        </linearGradient>
        <linearGradient id="vOrb2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.95"/>
          <stop offset="55%" stop-color="#0284c7" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#1e3a8a" stop-opacity="0.4"/>
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#vBg)"/>
      <path d="M360 720 C420 260 980 120 1420 360 C1620 470 1610 740 1330 850 C960 990 420 930 360 720 Z" fill="url(#vOrb2)"/>
      <path d="M560 760 C650 380 1120 280 1460 490 C1580 565 1540 760 1280 860 C960 980 610 910 560 760 Z" fill="url(#vOrb1)" opacity="0.88"/>
      <path d="M680 620 C840 420 1180 390 1410 540 C1210 490 920 540 760 730 C690 695 655 655 680 620 Z" fill="#fef3c7" opacity="0.45"/>
    </svg>`)
  },
  {
    id: 'aurora',
    label: 'Cực quang Bắc Cực',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#020617"/><stop offset="65%" stop-color="#06202a"/><stop offset="100%" stop-color="#0b1324"/>
        </linearGradient>
        <linearGradient id="aur1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#34d399" stop-opacity="0"/><stop offset="40%" stop-color="#10b981" stop-opacity="0.72"/>
          <stop offset="75%" stop-color="#38bdf8" stop-opacity="0.58"/><stop offset="100%" stop-color="#0ea5e9" stop-opacity="0"/>
        </linearGradient>
        <filter id="ab" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="28"/></filter>
      </defs>
      <rect width="1920" height="1080" fill="url(#bg)"/>
      <path d="M-100 420 C360 120 780 580 1260 220 C1560 40 1780 260 2020 180 L2020 560 C1660 660 1280 420 860 660 C460 840 160 640 -100 720 Z" fill="url(#aur1)" filter="url(#ab)"/>
      <path d="M0 840 L340 700 L640 810 L1080 650 L1520 790 L1920 680 L1920 1080 L0 1080 Z" fill="#040914"/>
    </svg>`)
  },
  {
    id: 'bloom',
    label: 'Nova Bloom (Win11)',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="b0" cx="50%" cy="48%" r="72%">
          <stop offset="0%" stop-color="#172b58"/><stop offset="52%" stop-color="#0b152c"/><stop offset="100%" stop-color="#050914"/>
        </radialGradient>
        <linearGradient id="p1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.7"/></linearGradient>
        <linearGradient id="p2" x1="100%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1e3a8a" stop-opacity="0.8"/></linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#b0)"/>
      <path d="M520 690 C540 360 880 240 1230 340 C1380 385 1470 540 1350 690 C1200 880 790 890 520 690 Z" fill="url(#p2)" opacity="0.76"/>
      <path d="M620 740 C690 420 1020 310 1340 430 C1450 475 1480 650 1300 770 C1080 915 740 875 620 740 Z" fill="url(#p1)" opacity="0.85"/>
    </svg>`)
  },
  {
    id: 'minimal',
    label: 'macOS Studio Sáng',
    bg: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sbg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#dbeafe"/><stop offset="100%" stop-color="#fde68a"/>
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#sbg)"/>
      <circle cx="1460" cy="280" r="420" fill="#bae6fd" opacity="0.58"/>
      <circle cx="420" cy="820" r="460" fill="#fed7aa" opacity="0.55"/>
    </svg>`)
  }
];

// ============================================================================
// 18 BESPOKE MULTI-COLOR OS APPLICATION ICONS
// ============================================================================
const APP_ICON_SVGS = {
  explorer: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#e0f2fe"/>
    <path d="M4 15A11 11 0 0 1 15 4h10.5c-2.5 8-4 14.5-4 20h4.5c-.8 6-1.2 13-1 20H15A11 11 0 0 1 4 33V15Z" fill="#0284c7"/>
    <path d="M25.5 4c-2.5 8-4 14.5-4 20h4.5c-.8 6-1.2 13-1 20" stroke="#0c4a6e" stroke-width="1.6" stroke-opacity="0.3"/>
    <path d="M15.5 16v5M32.5 16v5" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M14 31c3.2 4.2 16.8 4.2 20 0" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  launchpad: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#1e293b"/>
    <rect x="10" y="10" width="7.5" height="7.5" rx="2.2" fill="#f43f5e"/>
    <rect x="20.25" y="10" width="7.5" height="7.5" rx="2.2" fill="#fb923c"/>
    <rect x="30.5" y="10" width="7.5" height="7.5" rx="2.2" fill="#facc15"/>
    <rect x="10" y="20.25" width="7.5" height="7.5" rx="2.2" fill="#4ade80"/>
    <rect x="20.25" y="20.25" width="7.5" height="7.5" rx="2.2" fill="#38bdf8"/>
    <rect x="30.5" y="20.25" width="7.5" height="7.5" rx="2.2" fill="#3b82f6"/>
    <rect x="10" y="30.5" width="7.5" height="7.5" rx="2.2" fill="#a855f7"/>
    <rect x="20.25" y="30.5" width="7.5" height="7.5" rx="2.2" fill="#ec4899"/>
    <rect x="30.5" y="30.5" width="7.5" height="7.5" rx="2.2" fill="#cbd5e1"/>
  </svg>`,

  browser: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="24" cy="24" r="20" fill="#ffffff"/>
    <path d="M24 4A20 20 0 0 1 41.32 14H24a10 10 0 0 0-8.66 5L8.68 7.5A19.95 19.95 0 0 1 24 4Z" fill="#ea4335"/>
    <path d="M41.32 14A20 20 0 0 1 24 44l8.66-15a10 10 0 0 0-8.66-15h17.32Z" fill="#fbbc05"/>
    <path d="M24 44A20 20 0 0 1 8.68 7.5L15.34 19A10 10 0 0 0 24 34c3.57 0 6.7-1.88 8.46-4.7L24 44Z" fill="#34a853"/>
    <circle cx="24" cy="24" r="9.5" fill="#ffffff"/>
    <circle cx="24" cy="24" r="7.4" fill="#1a73e8"/>
  </svg>`,

  terminal: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="7" width="40" height="34" rx="7" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <rect x="4" y="7" width="40" height="9" rx="7" fill="#1e293b"/>
    <circle cx="11" cy="11.5" r="2" fill="#f43f5e"/>
    <circle cx="17" cy="11.5" r="2" fill="#f59e0b"/>
    <circle cx="23" cy="11.5" r="2" fill="#10b981"/>
    <path d="M12 24l7 5-7 5" stroke="#34d399" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M23 34h12" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,

  editor: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="5" width="38" height="38" rx="9" fill="#0284c7"/>
    <path d="M19 16L11 24l8 8" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M29 16l8 8-8 8" stroke="#bae6fd" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M26 13l-4 22" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  word: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="11" y="5" width="30" height="38" rx="5" fill="#eff6ff"/>
    <path d="M19 15h16M19 22h16M19 29h12M19 35h9" stroke="#93c5fd" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="5" y="12" width="22" height="24" rx="5" fill="#2563eb"/>
    <path d="M10.5 18l2.5 12 3-8 3 8 2.5-12" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  sheet: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="11" y="5" width="30" height="38" rx="5" fill="#ecfdf5"/>
    <path d="M22 14h14M22 21h14M22 28h14M22 35h14M29 11v27" stroke="#6ee7b7" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="5" y="12" width="22" height="24" rx="5" fill="#059669"/>
    <path d="M12 19l8 10M20 19l-8 10" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  notes: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="7" y="5" width="34" height="38" rx="6" fill="#fde047"/>
    <path d="M7 11a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v4H7v-4Z" fill="#eab308"/>
    <path d="M14 23h20M14 30h14M14 36h10" stroke="#713f12" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M31 43v-8a2 2 0 0 1 2-2h8l-10 10Z" fill="#ca8a04"/>
  </svg>`,

  calendar: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="36" height="34" rx="7" fill="#f8fafc"/>
    <path d="M6 15a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v4H6v-4Z" fill="#ef4444"/>
    <path d="M16 5v6M32 5v6" stroke="#cbd5e1" stroke-width="3.2" stroke-linecap="round"/>
    <text x="24" y="35" text-anchor="middle" fill="#0f172a" font-family="sans-serif" font-size="16" font-weight="800">28</text>
  </svg>`,

  music: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="5" width="38" height="38" rx="11" fill="#ec4899"/>
    <circle cx="24" cy="24" r="14" fill="#9d174d" opacity="0.45"/>
    <path d="M20 31V17l13-3v14" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="17" cy="31" r="4" fill="#ffffff"/>
    <circle cx="30" cy="28" r="4" fill="#fde047"/>
  </svg>`,

  camera: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 11l3-4h10l3 4h6a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5h6Z" fill="#334155"/>
    <circle cx="24" cy="26" r="10" fill="#0f172a" stroke="#94a3b8" stroke-width="2.5"/>
    <circle cx="24" cy="26" r="6" fill="#0ea5e9"/>
    <circle cx="22" cy="24" r="2" fill="#e0f2fe"/>
    <circle cx="36" cy="17" r="2.2" fill="#f43f5e"/>
  </svg>`,

  paint: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 6C14 6 6 14 6 24s8 18 18 18h4a5 5 0 0 0 0-10h-2a4 4 0 0 1 0-8h8a8 8 0 0 0 8-8c0-5.5-8-10-18-10Z" fill="#f8fafc"/>
    <circle cx="16" cy="20" r="3.5" fill="#ef4444"/>
    <circle cx="22" cy="14" r="3.5" fill="#f59e0b"/>
    <circle cx="31" cy="14" r="3.5" fill="#10b981"/>
    <circle cx="15" cy="29" r="3.5" fill="#3b82f6"/>
  </svg>`,

  viewer: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="7" width="38" height="34" rx="7" fill="#7c3aed"/>
    <circle cx="16" cy="17" r="4" fill="#fde047"/>
    <path d="M7 36l11-12 7 7 7-9 9 14H7Z" fill="#c4b5fd"/>
    <path d="M18 36l10-11 11 11H18Z" fill="#ddd6fe"/>
  </svg>`,

  weather: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="5" width="38" height="38" rx="11" fill="#0284c7"/>
    <circle cx="30" cy="18" r="7.5" fill="#fbbf24"/>
    <path d="M16 34h17a6 6 0 0 0 .8-11.9A8.5 8.5 0 0 0 17.5 20a6.5 6.5 0 0 0-1.5 14Z" fill="#f8fafc"/>
  </svg>`,

  calculator: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="4" width="32" height="40" rx="7" fill="#1e293b"/>
    <rect x="13" y="9" width="22" height="9" rx="3" fill="#0f766e"/>
    <circle cx="16" cy="25" r="2.8" fill="#cbd5e1"/><circle cx="24" cy="25" r="2.8" fill="#cbd5e1"/><circle cx="32" cy="25" r="2.8" fill="#f59e0b"/>
    <circle cx="16" cy="33" r="2.8" fill="#cbd5e1"/><circle cx="24" cy="33" r="2.8" fill="#cbd5e1"/><rect x="29" y="30" width="6" height="9" rx="3" fill="#f59e0b"/>
  </svg>`,

  arcade: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="12" width="38" height="24" rx="12" fill="#4f46e5"/>
    <path d="M15 20v8M11 24h8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="31" cy="21" r="2.4" fill="#34d399"/>
    <circle cx="36" cy="24" r="2.4" fill="#fbbf24"/>
    <circle cx="31" cy="27" r="2.4" fill="#f43f5e"/>
  </svg>`,

  tools: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="5" width="38" height="38" rx="10" fill="#0f766e"/>
    <path d="M15 33l16-16M27 13a6 6 0 0 1 8 8l-2 2-6-6 2-2M19 25l4 4-8 8a2.8 2.8 0 0 1-4-4l8-8Z" stroke="#ccfbf1" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  taskmgr: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="7" width="38" height="34" rx="7" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <path d="M9 28h7l4-12 6 20 5-14 4 6h4" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  settings: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="5" width="38" height="38" rx="10" fill="#475569"/>
    <circle cx="24" cy="24" r="10" stroke="#e2e8f0" stroke-width="4.5" stroke-dasharray="5 3.8"/>
    <circle cx="24" cy="24" r="5" fill="#f8fafc"/>
  </svg>`,

  keynote: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#0284c7"/>
    <rect x="11" y="11" width="26" height="16" rx="3" fill="#f8fafc"/>
    <path d="M16 21l4-4 4 3 6-6" stroke="#0284c7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 27v9M17 36h14" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  linuxvm: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#111827"/>
    <ellipse cx="24" cy="27" rx="11" ry="12" fill="#f8fafc"/>
    <path d="M14 23c0-7 4.2-13 10-13s10 6 10 13c0 2-1 4-2 5-1-5-3.5-8-8-8s-7 3-8 8c-1-1-2-3-2-5Z" fill="#0f172a"/>
    <circle cx="20.5" cy="17.5" r="2" fill="#ffffff"/><circle cx="27.5" cy="17.5" r="2" fill="#ffffff"/>
    <circle cx="20.8" cy="17.5" r="1" fill="#0f172a"/><circle cx="27.2" cy="17.5" r="1" fill="#0f172a"/>
    <path d="M20 21.5h8l-4 3.5-4-3.5Z" fill="#f59e0b"/>
    <ellipse cx="18" cy="38" rx="4" ry="2" fill="#f59e0b"/><ellipse cx="30" cy="38" rx="4" ry="2" fill="#f59e0b"/>
  </svg>`,

  appstore: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="as_g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset=".5" stop-color="#0a84ff"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#as_g)"/>
    <path d="M24 12 14 33M24 12l10 21M12 27.5h24" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
  </svg>`,

  chplay: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M13.5 11.8c-.4.4-.7 1.1-.7 1.9v20.6c0 .8.3 1.5.7 1.9l.1.1 11.7-11.7v-.3L13.6 11.7l-.1.1Z" fill="#00d2ff"/>
    <path d="M29.2 28.4 25.3 24.5v-.3l3.9-3.9.1.1 4.6 2.6c1.3.7 1.3 2 0 2.7l-4.6 2.6-.1.1Z" fill="#ffce00"/>
    <path d="M29.3 28.3 25.3 24.3 13.5 36.1c.4.5 1.2.5 2 .1l13.8-7.9Z" fill="#f14336"/>
    <path d="M29.3 20.3 15.5 12.4c-.8-.5-1.6-.4-2 .1l11.8 11.8 4-4Z" fill="#00f076"/>
  </svg>`,

  pomodoro: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#e11d48"/>
    <circle cx="24" cy="26" r="11" fill="#fff1f2"/>
    <path d="M24 26v-6M24 26l4 3" stroke="#e11d48" stroke-width="3" stroke-linecap="round"/>
    <path d="M20 11h8M24 11v4" stroke="#fecdd3" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  kanban: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#4f46e5"/>
    <rect x="10" y="11" width="8" height="24" rx="2.5" fill="#e0e7ff"/>
    <rect x="20" y="11" width="8" height="17" rx="2.5" fill="#a5b4fc"/>
    <rect x="30" y="11" width="8" height="21" rx="2.5" fill="#34d399"/>
  </svg>`,

  typing: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#0891b2"/>
    <rect x="9" y="15" width="30" height="18" rx="4" fill="#ecfeff"/>
    <path d="M13 21h4M20 21h4M27 21h8M15 27h18" stroke="#0891b2" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  diff: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#334155"/>
    <rect x="9" y="11" width="13" height="26" rx="3" fill="#fecaca"/>
    <rect x="26" y="11" width="13" height="26" rx="3" fill="#bbf7d0"/>
    <path d="M13 18h5M13 24h5M30 18h5M30 24h5M32.5 21.5v5" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  skillhub: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sh_g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#6366f1"/><stop offset=".55" stop-color="#0ea5e9"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#sh_g)"/>
    <path d="M24 11l3.2 9.2L36.5 23.5l-9.3 3.3L24 36l-3.2-9.2-9.3-3.3 9.3-3.3L24 11Z" fill="#ffffff"/>
    <circle cx="35.5" cy="13.5" r="2.8" fill="#fde68a"/>
    <circle cx="13.5" cy="34.5" r="2.2" fill="#bae6fd"/>
  </svg>`,

  filereader: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="fr_g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#ef4444"/><stop offset=".55" stop-color="#f97316"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#fr_g)"/>
    <path d="M14 11h13l7 7v19a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2Z" fill="#ffffff"/>
    <path d="M27 11v7h7" fill="#fed7aa"/>
    <rect x="16" y="22" width="14" height="3" rx="1.5" fill="#ef4444"/>
    <rect x="16" y="28" width="11" height="2.6" rx="1.3" fill="#64748b"/>
    <rect x="16" y="33" width="8" height="2.6" rx="1.3" fill="#94a3b8"/>
  </svg>`,

  exerunner: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ex_g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#0284c7"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#ex_g)"/>
    <rect x="10" y="10" width="13" height="13" rx="2.5" fill="#e0f2fe"/>
    <rect x="25" y="10" width="13" height="13" rx="2.5" fill="#bae6fd"/>
    <rect x="10" y="25" width="13" height="13" rx="2.5" fill="#93c5fd"/>
    <path d="M27 27.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7Z" fill="#fbbf24"/>
    <path d="M31.5 29v5M29 31.5h5" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  antigravity: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ag_app" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#0f172a"/><stop offset=".5" stop-color="#312e81"/><stop offset="1" stop-color="#0c4a6e"/></linearGradient>
    <linearGradient id="ag_tri" x1="12" y1="9" x2="36" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#ag_app)"/>
    <path d="M24 9.5 36.5 36.2c.6 1.3-.8 2.6-2.1 1.8L24 31.8 13.6 38c-1.3.8-2.7-.5-2.1-1.8L24 9.5Z" fill="url(#ag_tri)"/>
    <circle cx="24" cy="24" r="3.4" fill="#ffffff"/>
  </svg>`,

  chatgpt: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#10a37f"/>
    <path d="M24 12.5a6.5 6.5 0 0 1 6 4 6.5 6.5 0 0 1 5.5 9.8 6.5 6.5 0 0 1-5.5 9.7 6.5 6.5 0 0 1-12 0 6.5 6.5 0 0 1-5.5-9.7 6.5 6.5 0 0 1 5.5-9.8 6.5 6.5 0 0 1 6-4Z" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="24" cy="24" r="4.2" fill="#ffffff"/>
  </svg>`,

  deepseek: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ds_g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#2563eb"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#ds_g)"/>
    <path d="M12 27c0-7.5 6-13 14-13 5.5 0 9.5 3 11 7.5-2.5-1-5.2-.3-6.8 1.5 2.4 1.6 3.8 4 3.8 6.8 0 2.7-1.6 4.7-4.5 4.7H18.5C14.5 34.5 12 31.4 12 27Z" fill="#ffffff"/>
    <circle cx="21.5" cy="23.5" r="2.1" fill="#2563eb"/>
    <path d="M11 21c2.2-1.2 4.5-1.2 6.5 0" stroke="#93c5fd" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  claude: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#d97757"/>
    <path d="M24 10v28M10 24h28M14 14l20 20M34 14 14 34" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="4.5" fill="#fef3c7"/>
  </svg>`,

  gemini: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gm_bg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#1e1b4b"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
    <linearGradient id="gm_s" x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset=".5" stop-color="#818cf8"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#gm_bg)"/>
    <path d="M24 9c1.5 9.2 5.8 13.5 15 15-9.2 1.5-13.5 5.8-15 15-1.5-9.2-5.8-13.5-15-15 9.2-1.5 13.5-5.8 15-15Z" fill="url(#gm_s)"/>
  </svg>`,

  grok: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#090d16" stroke="#475569" stroke-width="1.5"/>
    <circle cx="24" cy="24" r="11" stroke="#f8fafc" stroke-width="3.2"/>
    <path d="M13 35 35 13" stroke="#38bdf8" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`,

  youtube: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <rect x="7" y="13" width="34" height="22" rx="6" fill="#ff0000"/>
    <polygon points="21,18.5 31,24 21,29.5" fill="#ffffff"/>
  </svg>`,

  gdrive: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#f8fafc"/>
    <path d="M18.5 11h11l10 17.5h-11L18.5 11Z" fill="#fbbc05"/>
    <path d="M18.5 11 8.5 28.5 14 37.5l10-17.5L18.5 11Z" fill="#34a853"/>
    <path d="M14 37.5h20l5.5-9h-20l-5.5 9Z" fill="#4285f4"/>
  </svg>`,

  gtranslate: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <rect x="7" y="8" width="21" height="24" rx="5" fill="#4285f4"/>
    <path d="M12.5 25l4.8-12h1.6l4.8 12h-2.4l-1.1-3h-4.2l-1.1 3h-2.4Zm4.2-5h2.8L18.1 15.8 16.7 20Z" fill="#ffffff"/>
    <rect x="20" y="16" width="21" height="24" rx="5" fill="#e2e8f0"/>
    <path d="M25.5 24h10M30.5 21.5V24M27 24c1.2 4 4.2 7 7.5 8.5M34 24c-1.2 4-4.2 7-7.5 8.5" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  gmaps: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#f8fafc"/>
    <path d="M24 9c-7.2 0-13 5.7-13 12.8C11 30.8 24 41 24 41s13-10.2 13-19.2C37 14.7 31.2 9 24 9Z" fill="#34a853"/>
    <path d="M24 9c-7.2 0-13 5.7-13 12.8 0 3.2 1.7 6.5 4 9.5L24 21.8V9Z" fill="#ea4335"/>
    <path d="M24 9v12.8l9 9.5c2.3-3 4-6.3 4-9.5C37 14.7 31.2 9 24 9Z" fill="#4285f4"/>
    <path d="M15 31.3c3 3.9 6.8 7.5 9 9.7 2.2-2.2 6-5.8 9-9.7L24 21.8l-9 9.5Z" fill="#fbbc05"/>
    <circle cx="24" cy="21.5" r="5.5" fill="#ffffff"/>
  </svg>`,

  gmail: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M10 17v18a2 2 0 0 0 2 2h4V23l-6-6Z" fill="#4285f4"/>
    <path d="M38 17v18a2 2 0 0 1-2 2h-4V23l6-6Z" fill="#34a853"/>
    <path d="M10 17l14 10.5L38 17v-2a3 3 0 0 0-4.8-2.4L24 19.5l-9.2-6.9A3 3 0 0 0 10 15v2Z" fill="#ea4335"/>
    <path d="M32 23l6-4.5V15a3 3 0 0 0-4.8-2.4L32 13.5V23Z" fill="#fbbc05"/>
  </svg>`,

  gdocs: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M14 9h14l8 8v21a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" fill="#4285f4"/>
    <path d="M28 9v8h8l-8-8Z" fill="#1967d2"/>
    <path d="M17 22h14M17 27h14M17 32h9" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  gsheets: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M14 9h14l8 8v21a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" fill="#0f9d58"/>
    <path d="M28 9v8h8l-8-8Z" fill="#0b8043"/>
    <rect x="17" y="21" width="14" height="12" rx="1.5" stroke="#ffffff" stroke-width="2"/>
    <path d="M17 25h14M17 29h14M23 21v12" stroke="#ffffff" stroke-width="1.8"/>
  </svg>`,

  gslides: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M14 9h14l8 8v21a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" fill="#f4b400"/>
    <path d="M28 9v8h8l-8-8Z" fill="#e37400"/>
    <rect x="16.5" y="21" width="15" height="11" rx="1.8" fill="#ffffff"/>
    <rect x="19" y="23.5" width="10" height="6" rx="1" fill="#f4b400"/>
  </svg>`,

  gphotos: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M24 24h-12a6 6 0 0 1 6-6h6v6Z" fill="#fbbc05"/>
    <path d="M24 24V12a6 6 0 0 1 6 6v6h-6Z" fill="#ea4335"/>
    <path d="M24 24h12a6 6 0 0 1-6 6h-6v-6Z" fill="#4285f4"/>
    <path d="M24 24v12a6 6 0 0 1-6-6v-6h6Z" fill="#34a853"/>
  </svg>`,

  gcalendar: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <rect x="10" y="10" width="28" height="28" rx="5" fill="#ffffff" stroke="#4285f4" stroke-width="3.2"/>
    <path d="M10 15a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v3H10v-3Z" fill="#4285f4"/>
    <path d="M31 38h2a5 5 0 0 0 5-5v-2h-7v7Z" fill="#ea4335"/>
    <path d="M10 31v2a5 5 0 0 0 5 5h16v-4H14v-3h-4Z" fill="#34a853"/>
    <path d="M34 18h4v13h-4V18Z" fill="#fbbc05"/>
    <text x="23" y="31" text-anchor="middle" fill="#1a73e8" font-family="sans-serif" font-size="13.5" font-weight="800">31</text>
  </svg>`,

  gkeep: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#fbbc05"/>
    <path d="M24 12a9 9 0 0 0-5.4 16.2c.9.7 1.4 1.7 1.4 2.8v1h8v-1c0-1.1.5-2.1 1.4-2.8A9 9 0 0 0 24 12Z" fill="#ffffff"/>
    <rect x="20" y="34" width="8" height="3" rx="1.5" fill="#ffffff"/>
  </svg>`,

  gmeet: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M11 17a3 3 0 0 1 3-3h14v10H11V17Z" fill="#4285f4"/>
    <path d="M11 24h17v10H14a3 3 0 0 1-3-3v-7Z" fill="#34a853"/>
    <path d="M28 14h3a3 3 0 0 1 3 3v7h-6V14Z" fill="#fbbc05"/>
    <path d="M28 24h6v7a3 3 0 0 1-3 3h-3V24Z" fill="#0f9d58"/>
    <path d="M34 20.5l6.5-5v17l-6.5-5v-7Z" fill="#ea4335"/>
  </svg>`,

  gforms: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#ffffff"/>
    <path d="M14 9h14l8 8v21a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" fill="#673ab7"/>
    <path d="M28 9v8h8l-8-8Z" fill="#4527a0"/>
    <circle cx="17.5" cy="22.5" r="1.6" fill="#ffffff"/><path d="M21.5 22.5h9.5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="17.5" cy="28" r="1.6" fill="#ffffff"/><path d="M21.5 28h9.5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="17.5" cy="33.5" r="1.6" fill="#ffffff"/><path d="M21.5 33.5h7" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  gnotebook: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="11" fill="#1e1b4b"/>
    <path d="M11 31c0-9.4 7.6-17 17-17 5 0 9.5 2.2 12.6 5.6" stroke="#818cf8" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M16 31c0-6.6 5.4-12 12-12 3.8 0 7.2 1.8 9.4 4.5" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M21 31c0-3.9 3.1-7 7-7 2.4 0 4.5 1.2 5.8 3" stroke="#e0e7ff" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="28" cy="31" r="2.8" fill="#ffffff"/>
  </svg>`,

  trash: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 14h28l-3 26a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4l-3-26Z" fill="#64748b"/>
    <path d="M8 12h32" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 12V9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" stroke="#94a3b8" stroke-width="3"/>
    <path d="M19 20v16M24 20v16M29 20v16" stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`
};

export function appIconEl(appId, size = 34) {
  const wrap = document.createElement('span');
  wrap.className = 'app-color-icon';
  wrap.style.width = `${size}px`;
  wrap.style.height = `${size}px`;
  wrap.innerHTML = APP_ICON_SVGS[appId] || APP_ICON_SVGS.explorer;
  return wrap;
}

// ============================================================================
// UI CHROME STROKE ICONS
// ============================================================================
const STROKE_PATHS = {
  os: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><circle cx="12" cy="10" r="2"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/>',
  fileCode: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/><path d="m10 13-2 2 2 2M14 13l2 2-2 2"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h4M8 15h2M12 15h2M16 15v3M8 18h2M12 18h2"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
  note: '<path d="M15 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8l6-6V5a2 2 0 0 0-2-2h-3Z"/><path d="M14 21v-6h6M8 9h8M8 13h5"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6-2-2-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  power: '<path d="M12 3v9"/><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19.5" r="1"/>',
  wifiOff: '<path d="M2 2l20 20M8.53 16.11a6 6 0 0 1 6.95 0M5 12.55a11 11 0 0 1 5.17-2.39M14.2 10.2A11 11 0 0 1 19 12.55"/><circle cx="12" cy="19.5" r="1"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  volumeMute: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minus: '<path d="M5 12h14"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevLeft: '<path d="m15 18-6-6 6-6"/>',
  chevRight: '<path d="m9 18 6-6-6-6"/>',
  arrowUp: '<path d="m12 19V5M5 12l7-7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2V10Z"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
  rotateCw: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  gamepad: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  widget: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="12" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="17" width="8" height="4" rx="1"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  controlCenter: '<rect x="3" y="5" width="18" height="6" rx="3"/><circle cx="16" cy="8" r="2" fill="currentColor"/><rect x="3" y="13" width="18" height="6" rx="3"/><circle cx="8" cy="16" r="2" fill="currentColor"/>',
  battery: '<rect x="2" y="7" width="18" height="10" rx="2.5"/><path d="M22 10.5v3"/><rect x="5" y="10" width="11" height="4" rx="1" fill="currentColor"/>',
  macMark: '<path d="M12 2.5c1.5 0 2.7 1.1 2.7 2.5-1.4.2-2.7-.9-2.7-2.5Z" fill="currentColor"/><path d="M16.8 8.3c-1.3-.9-2.9-.8-4.2-.2-.4.2-.8.2-1.2 0-1.3-.6-2.9-.7-4.2.2-2.2 1.5-2.7 5.2-1.2 8.2 1 2 2.4 3.5 3.8 3.5.9 0 1.3-.5 2.2-.5s1.3.5 2.2.5c1.4 0 2.8-1.5 3.8-3.5.5-1 .8-2 .9-2.8-1.6-.7-2.6-2.2-2.1-4.1.1-.5.3-.9 0-1.3Z" fill="currentColor"/>',
  cursor: '<path d="M5 3l14 9-6.5 1.8L9.5 21 5 3Z"/>',
  store: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  slide: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  sparkles: '<path d="m12 3 1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3Z"/><path d="M19 3v3M17.5 4.5h3M5 17v3M3.5 18.5h3"/>',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5ZM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5Z"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8"/>',
  eyedropper: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  screenshot: '<path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v2M16 20h2a2 2 0 0 0 2-2v-2"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z"/>',
  qrcode: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M18 18h3v3h-3z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  network: '<path d="M7 16V4m0 0-3 3m3-3 3 3M17 8v12m0 0 3-3m-3 3-3-3"/>',
  harddrive: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 14h20M6 16.5h.01M10 16.5h.01"/>',
  gpu: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="9" cy="12" r="2.8"/><circle cx="16" cy="12" r="2.8"/><path d="M7 18v3M12 18v3M17 18v3"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01M9 17h6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0M18.63 13A17.89 17.89 0 0 1 18 8M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14M18 8a6 6 0 0 0-9.33-5M2 2l20 20"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  cast: '<path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6M2 20h.01"/>',
  accessibility: '<circle cx="12" cy="5" r="2"/><path d="m5 9 7 2 7-2M12 11v5m0 0-3 5m3-5 3 5"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  skipBack: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>',
  skipFwd: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  folderPlus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M12 11v5M9.5 13.5h5"/>',
  bookOpen: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2V4Z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7V4Z"/>',
  package: '<path d="m16.5 9.4-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12"/>',
  archive: '<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9M10 13h4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  winMark: '<rect x="3" y="3" width="8.2" height="8.2" rx="1.2" fill="#38bdf8" stroke="none"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="1.2" fill="#60a5fa" stroke="none"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="1.2" fill="#2563eb" stroke="none"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="1.2" fill="#0ea5e9" stroke="none"/>',
  replace: '<path d="M14 4c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V4Z"/><path d="M2 14c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4Z"/><path d="M10 6H6a2 2 0 0 0-2 2v2M14 18h4a2 2 0 0 0 2-2v-2"/>'
};

export function svgStroke(name, size = 18, extraClass = '') {
  const path = STROKE_PATHS[name] || STROKE_PATHS.file;
  const cls = extraClass ? ` class="icon ${escHtml(extraClass)}"` : ' class="icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function strokeIconEl(name, size = 18, extraClass = '') {
  const wrap = document.createElement('span');
  wrap.className = 'icon-wrap';
  wrap.innerHTML = svgStroke(name, size, extraClass);
  return wrap.firstElementChild;
}

export const APP_ICON_KEYS = Object.keys(APP_ICON_SVGS);
export const STROKE_ICON_KEYS = Object.keys(STROKE_PATHS);
