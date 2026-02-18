import L from 'leaflet';

// Фикс стандартных иконок Leaflet + Vite [web:69]
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl:       new URL('leaflet/dist/images/marker-icon.png',    import.meta.url).href,
    shadowUrl:     new URL('leaflet/dist/images/marker-shadow.png',  import.meta.url).href,
});

// Кастомная SVG-иконка (inline, без внешних файлов)
function svgIcon(svg: string, size = 36): L.DivIcon {
    return L.divIcon({
        html: svg,
        className: '',
        iconSize:   [size, size],
        iconAnchor: [size / 2, size],
        popupAnchor:[0, -size],
    });
}

// Иконка курьера по статусу
export function courierIcon(status: string): L.DivIcon {
    const colors: Record<string, string> = {
        available: '#22c55e',
        busy:      '#3b82f6',
        on_break:  '#f59e0b',
        offline:   '#6b7280',
    };
    const color = colors[status] ?? '#6b7280';
    return svgIcon(
        `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
      <circle cx="18" cy="18" r="16" fill="${color}" stroke="#fff" stroke-width="2.5"/>
      <text x="18" y="23" text-anchor="middle" font-size="16" fill="white">🚴</text>
    </svg>`
    );
}

// Иконка заказа по приоритету и риску
export function orderIcon(priority: string, isAtRisk: boolean): L.DivIcon {
    const colors: Record<string, string> = {
        urgent:   '#ef4444',
        high:     '#f97316',
        standard: '#3b82f6',
        low:      '#6b7280',
    };
    const color = isAtRisk ? '#ef4444' : (colors[priority] ?? '#3b82f6');
    const pulse = isAtRisk
        ? `<circle cx="18" cy="12" r="14" fill="${color}" opacity="0.25">
         <animate attributeName="r" from="14" to="20" dur="1.5s" repeatCount="indefinite"/>
         <animate attributeName="opacity" from="0.25" to="0" dur="1.5s" repeatCount="indefinite"/>
       </circle>`
        : '';

    return svgIcon(
        `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
      ${pulse}
      <path d="M18 2 C11 2 6 8 6 14 C6 22 18 34 18 34 C18 34 30 22 30 14 C30 8 25 2 18 2Z"
            fill="${color}" stroke="#fff" stroke-width="2"/>
      <text x="18" y="18" text-anchor="middle" font-size="12" fill="white">📦</text>
    </svg>`,
        36
    );
}
