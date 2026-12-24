/* Line icons (16 px, stroke in the text colour), in the spirit of Adobe Spectrum: replaces the emoji of the buttons. */
const P: Record<string, string> = {
  box: '<path d="M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5z"/><path d="M3.5 6.5 10 10l6.5-3.5M10 10v7"/>',
  list: '<path d="M7.5 5H17M7.5 10H17M7.5 15H17"/><path d="M3.5 5h.5M3.5 10h.5M3.5 15h.5" stroke-width="2"/>',
  press: '<path d="M3 16h14M5.5 16v-3h9v3"/><path d="M10 3v6.5M7.5 7.2 10 9.7l2.5-2.5"/>',
  note: '<path d="M8 15V4.5l8-1.5v10.5"/><circle cx="5.8" cy="15" r="2.2"/><circle cx="13.8" cy="13.5" r="2.2"/>',
  digits: '<rect x="2.5" y="4" width="15" height="12" rx="1.5"/><path d="M5.5 7h3v3h-3v3h3M14.5 7v6M11.5 7v3h3"/>',
  fork: '<path d="M10 17v-5M10 12 5 7V3M10 12l5-5V3M3 5l2-2 2 2M13 5l2-2 2 2"/>',
  calc: '<path d="M6 3.5v5M3.5 6h5M12 6h5M4 12l4 4M8 12l-4 4M12 12.5h5M12 15.5h5"/>',
  eraser: '<path d="M7.5 16.5 3 12l8-8.5 6 6-7 7zM7 8l6 6M7.5 16.500H17"/>',
  line: '<path d="M4 16 16 4"/>',
  rect: '<rect x="3" y="5" width="14" height="10" rx=".5"/>',
  circle: '<circle cx="10" cy="10" r="6.5"/>',
  fill: '<path d="M8.5 3.5 15.5 10.5 9.5 16 3.5 10zM3.5 10h11.500M17 13.500c.8 1.2 1 1.7 1 2.200a1 1 0 0 1-2 0c0-.5.2-1 1-2.200z"/>',
  brush: '<path d="M16.5 3.5 9 11M9 11c-2-1-4 .5-4 2.5 0 1.5-.8 2.2-2 2.5 3 1.2 7 .5 7.5-2.5.1-1-.5-2-1.5-2.500z"/>',
  pattern: '<rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 7.700h14M3 12.300h14M7.7 3v14M12.3 3v14"/>',
  bar: '<rect x="2.5" y="7" width="15" height="6" rx="1"/><path d="M4.5 10h6" stroke-width="3"/>',
  smile: '<circle cx="10" cy="10" r="7"/><path d="M7.5 8h0M12.5 8h0" stroke-width="2"/><path d="M7 12c1.5 1.8 4.5 1.8 6 0"/>',
  blocks: '<path d="M3 4h6v3h3V4h5v6H3z"/><path d="M3 12.5h9V17H3z"/>',
  bulb: '<path d="M7.5 14.5c0-2-2.5-3-2.5-6a5 5 0 0 1 10 0c0 3-2.5 4-2.5 6zM8 17h4"/>',
  copy: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M13 7V3H3v10h4"/>',
  close: '<path d="M5 5l10 10M15 5 5 15"/>',
  help: '<circle cx="10" cy="10" r="7"/><path d="M7.8 8a2.2 2.2 0 1 1 3.2 2c-.8.4-1 .8-1 1.600M10 14v.3"/>',
  wifi: '<path d="M2.5 8a11 11 0 0 1 15 0M5 11a7 7 0 0 1 10 0M7.5 14a3.5 3.5 0 0 1 5 0"/><circle cx="10" cy="16.5" r=".6"/>',
  home: '<path d="M3 8.5 10 3l7 5.5V17H3z"/><path d="M8 17v-5h4v5"/>',
  folder: '<path d="M2.5 5.5h5l1.5 2h8.5v8.5h-15z"/>',
  play: '<path d="M6 4l10 6-10 6z"/>',
  pause: '<path d="M6.5 4v12M13.5 4v12"/>',
  stop: '<rect x="5" y="5" width="10" height="10" rx="1"/>',
  step: '<path d="M4 4l7 6-7 6zM14 4v12"/>',
  upload: '<path d="M10 14V3M5.5 7.5 10 3l4.5 4.5M3 17h14"/>',
  write: '<path d="M10 3v11M5.5 9.5 10 14l4.5-4.5M3 17h14"/>',
  tools: '<path d="M12.5 3.5a3.5 3.5 0 0 0-3.3 4.6L3.5 13.8a1.4 1.4 0 0 0 2 2l5.7-5.7a3.5 3.5 0 0 0 4.6-3.3l-2 .8-1.9-1.9z"/>',
  gear: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"/>',
  undo: '<path d="M7 5 3.5 8.5 7 12"/><path d="M3.5 8.5H12a4.5 4.5 0 0 1 0 9H9"/>',
  redo: '<path d="M13 5l3.5 3.5L13 12"/><path d="M16.5 8.5H8a4.5 4.5 0 0 0 0 9h3"/>',
  plus: '<path d="M10 4v12M4 10h12"/>',
  screen: '<rect x="2.5" y="4" width="15" height="10" rx="1"/><path d="M7 17h6M10 14v3"/>',
  hand: '<path d="M7 10V4.5a1.2 1.2 0 0 1 2.4 0V9M9.4 9V3.5a1.2 1.2 0 0 1 2.4 0V9M11.8 9V4.5a1.2 1.2 0 0 1 2.4 0v6.5c0 3.3-2 6-5.2 6-2.4 0-3.6-1.3-4.8-3L2.6 10.6a1.2 1.2 0 0 1 2-1.3L7 12"/>',
  select: '<path d="M4 3l11 6-5 1.5L8 16z"/>',
  marquee: '<rect x="3" y="3" width="14" height="14" rx="1" stroke-dasharray="2.5 2"/>',
  pencil: '<path d="M13.5 3.5l3 3L7 16H4v-3z"/><path d="M11.5 5.5l3 3"/>',
  more: '<circle cx="4.5" cy="10" r=".9"/><circle cx="10" cy="10" r=".9"/><circle cx="15.5" cy="10" r=".9"/>',
  search: '<circle cx="8.5" cy="8.5" r="5"/><path d="M12.2 12.2 17 17"/>',
  pulse: '<path d="M2 10h3.5l2-5 3 10 2-5H18"/>',
  broom: '<path d="M14.5 2.5 9 8M4 11l5-3 3 3-3 5-5-1z"/><path d="M6.5 13.5l-2 2"/>',
  ruler: '<rect x="2" y="7" width="16" height="6" rx="1" transform="rotate(-45 10 10)"/><path d="M8 8l1.5 1.5M10.5 5.5 12 7M5.5 10.5 7 12"/>',
  bread: '<rect x="2.5" y="4.5" width="15" height="11" rx="1.5"/><path d="M5.5 7.5h0M8 7.5h0M10.5 7.5h0M13 7.5h0M5.5 10h0M8 10h0M10.5 10h0M13 10h0M5.5 12.5h0M8 12.5h0M10.5 12.5h0M13 12.5h0" stroke-width="1.8" stroke-linecap="round"/>',
  zoom: '<circle cx="8.5" cy="8.5" r="5"/><path d="M12.2 12.2 17 17M8.5 6.5v4M6.5 8.5h4"/>',
  zoomout: '<circle cx="8.5" cy="8.5" r="5"/><path d="M12.2 12.2 17 17M6.5 8.5h4"/>',
  fit: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>',
  wire: '<path d="M3 15c4 0 3-10 7-10s3 10 7 10"/><circle cx="3" cy="15" r="1.3"/><circle cx="17" cy="15" r="1.3"/>',
  board: '<rect x="2.5" y="4.5" width="15" height="11" rx="1.5"/><rect x="7" y="8" width="6" height="4"/><path d="M5 2.5v2M8 2.5v2M11 2.5v2M14 2.5v2"/>',
  chip: '<rect x="5" y="5" width="10" height="10" rx="1"/><path d="M8 2.5v2.5M12 2.5v2.5M8 15v2.5M12 15v2.5M2.5 8H5M2.5 12H5M15 8h2.5M15 12h2.5"/>',
  code: '<path d="M7 6 3 10l4 4M13 6l4 4-4 4M11 4 9 16"/>',
  split: '<rect x="2.5" y="3.5" width="15" height="13" rx="1"/><path d="M10 3.5v13"/>',
  share: '<circle cx="5" cy="10" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="15" cy="15" r="2"/><path d="M6.8 9l6.4-3M6.8 11l6.4 3"/>',
  clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/>',
  present: '<rect x="2.5" y="3.5" width="15" height="10" rx="1"/><path d="M10 13.5V17M7 17h6M8.5 6.5l3.5 2-3.5 2z"/>',
  export: '<path d="M10 3v9M6.5 8.5 10 12l3.5-3.5M4 14v3h12v-3"/>',
  fn: '<path d="M12.5 3.5c-2 0-2.5 1.5-2.8 3.5L8.5 14c-.3 2-1 2.5-2.5 2.5M6.5 8.5h6"/>',
  keyboard: '<rect x="2" y="5" width="16" height="10" rx="1.5"/><path d="M5 8h0M8 8h0M11 8h0M14 8h0M5 11h0M15 11h0M7.5 12h5" stroke-linecap="round" stroke-width="1.6"/>',
  expand: '<path d="M3 10h14M6 7l-3 3 3 3M14 7l3 3-3 3"/>',
  book: '<path d="M3 4.5h5a2 2 0 0 1 2 2V16a1.5 1.5 0 0 0-1.5-1.5H3zM17 4.5h-5a2 2 0 0 0-2 2V16a1.5 1.5 0 0 1 1.5-1.5H17z"/>',
  sync: '<path d="M16 8a6 6 0 0 0-11-2M4 12a6 6 0 0 0 11 2M5 2.5V6h3.5M15 17.5V14h-3.5"/>',
  usb: '<path d="M10 17V4M7.5 6.5 10 4l2.5 2.5M10 13l-4-2V8.5M10 11.5l4-2V7.5"/><circle cx="10" cy="17" r="1.2"/>',
  draw: '<path d="M3 17c2-1 3-4 6-4s2 3 5 3M12.5 3.5l3 3-6 6-3.5.5.5-3.5z"/>',
  sprite: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M7.5 8.5h0M12.5 8.5h0" stroke-width="2" stroke-linecap="round"/><path d="M7.5 12.5c1.5 1 3.5 1 5 0"/>',
  page: '<rect x="3.5" y="3" width="13" height="14" rx="1"/><path d="M6 6.5h8M6 9.5h5M6 12.5h8"/>',
  menu: '<path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13"/>',
  anim: '<rect x="2.5" y="5" width="10" height="10" rx="1"/><path d="M15 6.5v7M17.5 8v4"/>',
  glyph: '<rect x="4" y="3" width="12" height="14" rx="1"/><path d="M7 6h2M11 6h2M7 9h6M7 12h2M11 12h2"/>',
  library: '<rect x="3" y="3" width="4" height="14" rx=".5"/><rect x="8" y="3" width="4" height="14" rx=".5"/><path d="M13.5 4.5l3.5 1-3 11.5-3.5-1z"/>',
  trash: '<path d="M4 6h12M8 6V4h4v2M5.5 6l1 11h7l1-11"/>',
  tidy: '<path d="M3 5h14M3 10h9M3 15h12"/>',
  test: '<path d="M7 3v5a3 3 0 0 0 6 0V3M10 11v2.5a3.5 3.5 0 0 0 7 0V12"/><circle cx="17" cy="10.5" r="1.5"/>',
  chart: '<path d="M3 17h14"/><rect x="4.5" y="10" width="3" height="6"/><rect x="9" y="6" width="3" height="10"/><rect x="13.5" y="8" width="3" height="8"/>',
  check: '<path d="M4 10.5 8 14.5 16 5.5"/>',
  warn: '<path d="M10 3 18 17H2z"/><path d="M10 8v4M10 14.5v.5"/>',
};

/** An inline SVG icon. */
export function icon(name: string, size = 16): string {
  const d = P[name];
  if (!d) return '';
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

/** Puts an icon (and a label, or nothing for an icon-only button) on an element; the old text becomes its tooltip if it had none. */
export function setIcon(el: HTMLElement | null, name: string, label?: string) {
  if (!el) return;
  const old = el.textContent?.replace(/^[^\p{L}\p{N}]+/u, '').trim() ?? '';
  if (!el.title && old) el.title = old;
  el.innerHTML = icon(name) + (label === undefined ? (old ? `<span>${old}</span>` : '') : label ? `<span>${label}</span>` : '');
  el.classList.add('has-ic');
}
