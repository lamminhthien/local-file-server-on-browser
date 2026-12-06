/**
 * Windows 11 Fluent-style SVG icons, built-in desktop wallpapers,
 * and curated Unsplash.com wallpaper fallbacks.
 */

const BUILTIN_WALLPAPERS = [
  {
    id: 'win11-bloom-dark',
    name: 'Windows 11 Bloom (Dark)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="75%">
      <stop offset="0%" stop-color="#0d2a5c"/>
      <stop offset="55%" stop-color="#071530"/>
      <stop offset="100%" stop-color="#030816"/>
    </radialGradient>
    <radialGradient id="p1" cx="45%" cy="40%" r="55%">
      <stop offset="0%" stop-color="#60cdff" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#1d6fe8" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#0a2463" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="p2" cx="62%" cy="56%" r="52%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85"/>
      <stop offset="60%" stop-color="#2563eb" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="p3" cx="35%" cy="62%" r="48%">
      <stop offset="0%" stop-color="#818cf8" stop-opacity="0.75"/>
      <stop offset="65%" stop-color="#1d4ed8" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#090d24" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <path d="M960,180 C1240,180 1420,380 1320,620 C1220,860 920,900 720,760 C520,620 680,180 960,180 Z" fill="url(#p1)"/>
  <path d="M1040,260 C1360,220 1540,480 1360,720 C1180,960 840,860 760,640 C680,420 820,290 1040,260 Z" fill="url(#p2)"/>
  <path d="M840,340 C1060,260 1240,460 1180,700 C1120,940 740,940 600,740 C460,540 620,420 840,340 Z" fill="url(#p3)"/>
</svg>`),
  },
  {
    id: 'win11-bloom-light',
    name: 'Windows 11 Bloom (Light)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#dbeafe"/>
      <stop offset="50%" stop-color="#bfdbfe"/>
      <stop offset="100%" stop-color="#e0e7ff"/>
    </linearGradient>
    <radialGradient id="l1" cx="48%" cy="44%" r="50%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.88"/>
      <stop offset="60%" stop-color="#2563eb" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="l2" cx="60%" cy="55%" r="48%">
      <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.9"/>
      <stop offset="65%" stop-color="#3b82f6" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <ellipse cx="960" cy="540" rx="520" ry="380" fill="url(#l1)" transform="rotate(-14 960 540)"/>
  <ellipse cx="1050" cy="580" rx="440" ry="310" fill="url(#l2)" transform="rotate(18 1050 580)"/>
</svg>`),
  },
  {
    id: 'win11-sunrise',
    name: 'Captured Motion (Sunrise)',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e1b4b"/>
      <stop offset="50%" stop-color="#4c1d95"/>
      <stop offset="100%" stop-color="#7c2d12"/>
    </linearGradient>
    <radialGradient id="g1" cx="50%" cy="52%" r="55%">
      <stop offset="0%" stop-color="#fb923c" stop-opacity="0.9"/>
      <stop offset="45%" stop-color="#ec4899" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#311042" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="35%" cy="35%" r="50%">
      <stop offset="0%" stop-color="#f472b6" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#4c1d95" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="960" cy="560" r="560" fill="url(#g1)"/>
  <circle cx="640" cy="360" r="460" fill="url(#g2)"/>
</svg>`),
  },
  {
    id: 'win11-emerald',
    name: 'Emerald Aurora',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#022c22"/>
      <stop offset="55%" stop-color="#064e3b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="a1" cx="55%" cy="45%" r="58%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.78"/>
      <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#022c22" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <path d="M200,850 Q780,220 1750,380 L1920,1080 L0,1080 Z" fill="url(#a1)"/>
</svg>`),
  },
  {
    id: 'win11-midnight',
    name: 'Midnight Mica',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#09090b"/>
      <stop offset="50%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="m1" cx="72%" cy="28%" r="52%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#09090b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="m2" cx="25%" cy="76%" r="50%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#09090b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <rect width="1920" height="1080" fill="url(#m1)"/>
  <rect width="1920" height="1080" fill="url(#m2)"/>
</svg>`),
  },
  {
    id: 'win11-ocean',
    name: 'Ocean Flow',
    type: 'builtin',
    url:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#082f49"/>
      <stop offset="50%" stop-color="#0c4a6e"/>
      <stop offset="100%" stop-color="#164e63"/>
    </linearGradient>
    <radialGradient id="o1" cx="40%" cy="60%" r="58%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.68"/>
      <stop offset="60%" stop-color="#0284c7" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#082f49" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="820" cy="600" r="620" fill="url(#o1)"/>
</svg>`),
  },
];

/**
 * Curated high-resolution Unsplash.com photos used as fallback when offline
 * or when Unsplash search is unavailable.
 */
const CURATED_UNSPLASH_PHOTOS = [
  {
    id: 'unsplash-abstract-blue',
    title: 'Abstract Blue Waves',
    author: 'Milad Fakurian',
    authorUrl: 'https://unsplash.com/@fakurian',
    thumbUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=85',
    tags: ['windows 11', 'abstract', 'blue', '3d'],
  },
  {
    id: 'unsplash-mountain-dusk',
    title: 'Alpine Ridge at Dusk',
    author: 'Benjamin Voros',
    authorUrl: 'https://unsplash.com/@vorosbenisop',
    thumbUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=85',
    tags: ['nature', 'mountain', 'night', 'minimal'],
  },
  {
    id: 'unsplash-minimal-dunes',
    title: 'Minimal Desert Dunes',
    author: 'Sean Oulashin',
    authorUrl: 'https://unsplash.com/@oulashin',
    thumbUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=85',
    tags: ['ocean', 'nature', 'minimal'],
  },
  {
    id: 'unsplash-neon-tokyo',
    title: 'Neon City Reflections',
    author: 'Jezael Melgoza',
    authorUrl: 'https://unsplash.com/@jezar',
    thumbUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1920&q=85',
    tags: ['cyberpunk', 'city', 'night'],
  },
  {
    id: 'unsplash-space-nebula',
    title: 'Deep Space Nebula',
    author: 'NASA',
    authorUrl: 'https://unsplash.com/@nasa',
    thumbUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=85',
    tags: ['space', 'dark abstract', 'night'],
  },
  {
    id: 'unsplash-modern-arch',
    title: 'Glass Architecture Curves',
    author: 'Joel Filipe',
    authorUrl: 'https://unsplash.com/@joelfilip',
    thumbUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=85',
    tags: ['architecture', 'minimal', 'blue'],
  },
  {
    id: 'unsplash-aurora-forest',
    title: 'Northern Lights Mist',
    author: 'Johny Goerend',
    authorUrl: 'https://unsplash.com/@johnygoerend',
    thumbUrl: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=85',
    tags: ['nature', 'aurora', 'space'],
  },
  {
    id: 'unsplash-dark-gradient',
    title: 'Velvet Dark Geometry',
    author: 'Pawel Czerwinski',
    authorUrl: 'https://unsplash.com/@pawel_czerwinski',
    thumbUrl: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?auto=format&fit=crop&w=600&q=80',
    fullUrl: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?auto=format&fit=crop&w=1920&q=85',
    tags: ['dark abstract', 'windows 11', 'minimal'],
  },
];

/**
 * Render client-side Windows 11 Fluent SVG icon helper functions.
 */
function renderWin11IconHelpers() {
  return `
    const WIN11_SVG = {
      logo: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="2" width="9" height="9" rx="1.2" fill="#0078d4"/><rect x="13" y="2" width="9" height="9" rx="1.2" fill="#2899f5"/><rect x="2" y="13" width="9" height="9" rx="1.2" fill="#006cbe"/><rect x="13" y="13" width="9" height="9" rx="1.2" fill="#1886e3"/></svg>',
      explorer: '<svg viewBox="0 0 32 32" width="24" height="24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h6.1a2.5 2.5 0 0 1 1.77.73L15.14 7.5H26.5A2.5 2.5 0 0 1 29 10v14.5a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 24.5V7.5z" fill="#f5b82e"/><path d="M3 11h26v13.5a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 24.5V11z" fill="#ffd95a"/><rect x="8" y="16" width="16" height="11" rx="1.5" fill="#0078d4"/><rect x="12.5" y="18.5" width="7" height="2" rx="1" fill="#60cdff"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M2 6a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.4.59L11.4 6H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6z" fill="#d99b18"/><path d="M2 8.5h20V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5z" fill="#ffd44d"/></svg>',
      thisPc: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="12" rx="2" fill="#38bdf8"/><rect x="4.5" y="5.5" width="15" height="9" rx="1" fill="#0f172a"/><path d="M9 18h6l1 2H8l1-2z" fill="#94a3b8"/></svg>',
      image: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/><circle cx="8.5" cy="9.5" r="1.8" fill="#fbbf24"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 3.5H4.5z" fill="#38bdf8"/></svg>',
      video: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#312e81" stroke="#818cf8" stroke-width="1.5"/><path d="M10 8.8l6 3.2-6 3.2V8.8z" fill="#c7d2fe"/></svg>',
      audio: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#4c1d95" stroke="#c084fc" stroke-width="1.5"/><path d="M10 15V8.5l6-1.3v6.5" stroke="#f0abfc" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.8" cy="15.2" r="1.8" fill="#f0abfc"/><circle cx="14.8" cy="13.8" r="1.8" fill="#f0abfc"/></svg>',
      pdf: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#dc2626"/><path d="M14 3v5h5" fill="#fca5a5"/><text x="11.5" y="17.5" text-anchor="middle" font-size="6.2" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">PDF</text></svg>',
      word: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#1d4ed8"/><path d="M14 3v5h5" fill="#93c5fd"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">W</text></svg>',
      excel: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#15803d"/><path d="M14 3v5h5" fill="#86efac"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">X</text></svg>',
      powerpoint: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#c2410c"/><path d="M14 3v5h5" fill="#fdba74"/><text x="11.5" y="17.5" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Segoe UI,sans-serif">P</text></svg>',
      csv: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#0f766e"/><path d="M14 3v5h5" fill="#5eead4"/><path d="M7 12h9M7 15h9M7 18h9M11.5 12v6" stroke="#ccfbf1" stroke-width="1.2"/></svg>',
      text: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#334155"/><path d="M14 3v5h5" fill="#94a3b8"/><path d="M7.5 12h8M7.5 15h8M7.5 18h5" stroke="#e2e8f0" stroke-width="1.4" stroke-linecap="round"/></svg>',
      other: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 3h9l5 5v13a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 21V4.5A1.5 1.5 0 0 1 5 3z" fill="#475569"/><path d="M14 3v5h5" fill="#cbd5e1"/></svg>',
      personalize: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b" stroke="#60cdff" stroke-width="1.5"/><circle cx="9" cy="10" r="2" fill="#f472b6"/><path d="M4 17l5-5 3.5 3.5L16 12l4 5H4z" fill="#60cdff"/></svg>',
      server: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="6.5" rx="1.5" fill="#0284c7"/><rect x="4" y="13.5" width="16" height="6.5" rx="1.5" fill="#0369a1"/><circle cx="7.5" cy="7.2" r="1" fill="#34d399"/><circle cx="7.5" cy="16.8" r="1" fill="#34d399"/></svg>',
    };

    function getWin11IconSvg(entry, size = 20) {
      let key = 'other';
      if (entry && entry.isDirectory) {
        key = 'folder';
      } else if (entry && WIN11_SVG[entry.category]) {
        key = entry.category;
      }
      return '<span class="w11-icon" style="width:' + size + 'px;height:' + size + 'px">' + WIN11_SVG[key] + '</span>';
    }
  `;
}

module.exports = {
  BUILTIN_WALLPAPERS,
  CURATED_UNSPLASH_PHOTOS,
  renderWin11IconHelpers,
};
