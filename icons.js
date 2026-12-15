const icons={
 focus:'<circle cx="12" cy="12" r="7.3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1.35" fill="currentColor"/>',
 book:'<path d="M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M5 8l4 1M5 12l4 1M15 9l4-1M15 13l4-1"/>',
 settings:'<path d="m10 2-.6 2.6-2 .99-2.55-.68-2.25 3.92 1.87 1.87v2.6l-1.87 1.87 2.25 3.92 2.55-.68 2 .99L10 22h4l.6-2.6 2-.99 2.55.68 2.25-3.92-1.87-1.87v-2.6l1.87-1.87-2.25-3.92-2.55.68-2-.99L14 2Z"/><circle cx="12" cy="12" r="3.5"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 exit:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
 audio:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
 mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m-6 0 6-6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 bag:'<path d="M8 6a4 4 0 1 1 8 0M5 7h14l2 13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM4 12h6m4 0h6M12 10l2 2.5-2 3-2-3Z"/>',
 pause:'<path d="M8.4 6v12M15.6 6v12" stroke-width="3.6"/>',
 gem:'<path fill="#f8ba4f" d="m12 1 8 10-8 12-8-12Z"/><path d="m12 1-3 10 3 12 3-12ZM4 11h16"/>',
 wing:'<path d="M21 3C9 2 5 10 6 17c2-3 9-1 12-7l-6 1c4-2 7-2 9-8ZM3 21l9-12"/>',
 strike:'<path d="M3 18C3 11 12 3 22 2 10 10 18 14 3 18Zm3-1 12-6M9 21l12-8"/>',
 wind:'<path d="M2 8h9a3 3 0 1 0-3-3M4 12h15a3 3 0 1 0-3-3M2 16h11a3 3 0 1 1-3 3"/>',
 heal:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>'
}
export const ico=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
