import type { JSX } from 'preact';

/** Tiny 24×24 line pictograms shown beside each guide step (decorative). */
const P: Record<string, JSX.Element> = {
  home: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></>,
  explore: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  wrench: <path d="M14.5 6.5a4 4 0 0 0 5 5L12 19l-3 1 1-3 7.5-7.5zM14.5 6.5L17 4l3 3-2.5 2.5M4 20l4-4" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M10.3 3h3.4l.5 2.4 1.8 1 2.3-.8 1.7 2.9-1.8 1.6v2l1.8 1.6-1.7 2.9-2.3-.8-1.8 1-.5 2.4h-3.4l-.5-2.4-1.8-1-2.3.8-1.7-2.9 1.8-1.6v-2L3.9 8.5l1.7-2.9 2.3.8 1.8-1z" /></>,
  book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7" />,
  grad: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-9v.1" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  refresh: <path d="M20 11a8 8 0 0 0-14-4.5L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5m0 5v-5h-5" />,
  sos: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3v.1" /></>,
  pin: <><path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  layers: <path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" />,
  box: <path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  step: <circle cx="12" cy="12" r="3" />,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></>,
  drop: <path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z" />,
  flame: <path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2 2 2-.5-3 0-6 1-8.5z" />,
  hands: <><path d="M5 12V6m4 6V4m4 8V5m4 7v-4" /><path d="M5 12c0 5 3 8 7 8s7-3 7-8" /></>,
  cross: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  ear: <path d="M8 9a4 4 0 0 1 8 0c0 3-3 3.5-3 6.5a2.5 2.5 0 0 1-5 0" />,
  whistle: <><circle cx="9" cy="14" r="5" /><path d="M13 11l8-3M9 9V5" /></>,
  mirror: <><ellipse cx="12" cy="9" rx="6" ry="7" /><path d="M12 16v6m-3 0h6" /></>,
  torch: <><path d="M8 3h8l-1 6H9z" /><path d="M9 9h6v12H9zM12 12v3" /></>,
  tent: <path d="M2 20L12 4l10 16zM12 4v16M9 20l3-7 3 7" />,
  tree: <><path d="M12 3l6 8h-4l5 7H5l5-7H6z" /><path d="M12 18v3" /></>,
  rock: <path d="M3 19l4-8 4 3 3-7 7 12z" />,
  boot: <path d="M8 3h6v8l6 3v5H6V13l2-1z" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  thermo: <><path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z" /><path d="M12 8v8" /></>,
  warn: <><path d="M12 3l10 18H2z" /><path d="M12 10v5m0 3v.1" /></>,
  stop: <><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" /><path d="M7 12h10" /></>,
  arrows: <path d="M4 12h16m-5-5l5 5-5 5" />,
  people: <><circle cx="8" cy="7" r="3" /><circle cx="17" cy="8" r="2.5" /><path d="M2 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1.5 6 5" /></>,
  child: <><circle cx="12" cy="6" r="3" /><path d="M7 21v-6a5 5 0 0 1 10 0v6M10 21v-4m4 4v-4" /></>,
  pet: <path d="M5 11a2 2 0 1 0 0-.1M9 6a2 2 0 1 0 0-.1M15 6a2 2 0 1 0 0-.1M19 11a2 2 0 1 0 0-.1M12 12c4 0 6 3 6 5.5S15 20 12 20s-6 0-6-2.5 2-5.5 6-5.5z" />,
  pot: <path d="M4 10h16v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM2 10h20M8 6c0-2 2-2 2-4m4 4c0-2 2-2 2-4" />,
  bottle: <path d="M10 2h4v3l2 3v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8l2-3zM8 13h8" />,
  cloth: <path d="M4 5c5 3 11-3 16 0v14c-5-3-11 3-16 0z" />,
  rope: <path d="M4 18c0-6 6-4 8-8s-2-6 2-7M20 6c0 6-6 4-8 8s2 6-2 7" />,
  knife: <path d="M4 20L18 4c3 4 2 8-2 11zM4 20l4-1" />,
  bag: <><path d="M6 8h12l2 13H4z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  battery: <><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M21 10v4M7 10v4m4-4v4" /></>,
  car: <path d="M3 16v-4l2-5h14l2 5v4zM3 16v3h4v-3m10 0v3h4v-3M5 12h14" />,
  door: <path d="M6 21V3h12v18M3 21h18M15 12v.1" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M19 5l-2 2M7 17l-2 2" /></>,
  rain: <><path d="M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 0 7z" /><path d="M8 18l-1 3m5-3l-1 3m5-3l-1 3" /></>,
  wind: <path d="M3 8h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 18h7" />,
  snow: <path d="M12 2v20M4 7l16 10M4 17L20 7M9 4l3 2 3-2M9 20l3-2 3 2" />,
  bolt: <path d="M13 2L5 14h6l-1 8 8-12h-6z" />,
  heart: <path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3-2 7-10 13z" />,
  lungs: <path d="M12 3v9m0 0c-2 0-3 2-3 5s-4 2-5 0 1-9 4-10 4 3 4 5zm0 0c2 0 3 2 3 5s4 2 5 0-1-9-4-10-4 3-4 5z" />,
  bed: <path d="M3 18V6m0 8h18v4M3 14V11a2 2 0 0 1 2-2h5a3 3 0 0 1 3 3v2" />,
  note: <><path d="M5 3h14v18H5z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  check: <path d="M4 13l5 5L20 6" />,
  x: <path d="M5 5l14 14M19 5L5 19" />,
  shout: <path d="M3 10v4h4l6 4V6L7 10zM16 9c1.5 1.5 1.500 4.500 0 6M19 6c3 3 3 9 0 12" />,
  shield: <path d="M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z" />,
};

export const PICTO_IDS = Object.keys(P);

export function Picto({ id, size = 22 }: { id: string; size?: number }) {
  return (
    <svg class="picto" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      {P[id] ?? P.step}
    </svg>
  );
}
