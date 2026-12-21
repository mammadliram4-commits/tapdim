// Nümunə elanların şəkilləri (SVG ilə çəkilib). seed.js bunları bazaya yazır

// Hər şəkil: iki rəngli fon, kölgə və əşya
function picture(color1, color2, shadowWidth, drawing) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 400 250">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color1}"/><stop offset="1" stop-color="${color2}"/></linearGradient></defs>
<rect width="400" height="250" fill="url(#g)"/>
<ellipse cx="200" cy="222" rx="${shadowWidth}" ry="9" fill="#000" opacity="0.15"/>
${drawing}
</svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

module.exports = {
  'Qara qulaqlıq': picture('#c7d2fe', '#a5f3fc', 95, `
<rect x="125" y="120" width="150" height="96" rx="38" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/>
<path d="M126 158h148" stroke="#cbd5e1" stroke-width="3"/><circle cx="200" cy="180" r="4" fill="#34d399"/>
<g fill="#1f2937"><circle cx="160" cy="62" r="22"/><rect x="164" y="62" width="15" height="58" rx="7"/><circle cx="240" cy="62" r="22"/><rect x="221" y="62" width="15" height="58" rx="7"/></g>
<g fill="#4b5563"><circle cx="153" cy="60" r="10"/><circle cx="247" cy="60" r="10"/></g>`),

  'Riyaziyyat dəftəri': picture('#fef08a', '#fdba74', 90, `
<g transform="rotate(-7 200 125)"><rect x="132" y="36" width="142" height="180" rx="8" fill="#1d4ed8"/><rect x="138" y="36" width="142" height="180" rx="8" fill="#f8fafc"/><rect x="128" y="32" width="142" height="180" rx="8" fill="#3b82f6"/>
<rect x="128" y="32" width="20" height="180" rx="8" fill="#1e40af"/><rect x="164" y="62" width="90" height="46" rx="5" fill="#fff"/>
<path d="M174 78h70M174 92h48" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
<text x="209" y="168" font-family="Arial" font-size="34" font-weight="bold" text-anchor="middle" fill="#dbeafe">a²+b²</text></g>`),

  'Göy çətir': picture('#bae6fd', '#ddd6fe', 80, `
<path d="M200 38v150a17 17 0 0 0 34 0" fill="none" stroke="#a16207" stroke-width="9" stroke-linecap="round"/>
<path d="M200 28v16" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
<path d="M85 134a115 96 0 0 1 230 0q-19-18-38 0q-19-18-39 0q-19-18-38 0q-19-18-38 0q-19-18-39 0q-19-18-38 0z" fill="#2563eb"/>
<path d="M162 134q0-70 38-96q38 26 38 96q-19-18-38 0q-19-18-38 0z" fill="#3b82f6"/>`),

  'USB yaddaş kartı': picture('#d9f99d', '#99f6e4', 100, `
<g transform="rotate(-14 200 130)"><path d="M122 130c-46-8-62 40-28 52s52-24 24-40" fill="none" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
<rect x="250" y="106" width="58" height="48" rx="4" fill="#cbd5e1" stroke="#94a3b8" stroke-width="3"/><path d="M270 118h14v9h-14zM270 134h14v9h-14z" fill="#64748b"/>
<rect x="116" y="92" width="140" height="76" rx="16" fill="#1f2937"/><circle cx="135" cy="130" r="8" fill="#d9f99d"/>
<text x="198" y="140" font-family="Arial" font-size="26" font-weight="bold" text-anchor="middle" fill="#e5e7eb">32 GB</text></g>`),

  'Gümüşü qol saatı': picture('#e9d5ff', '#fbcfe8', 60, `
<path d="M172 18h56l6 56h-68zM166 176h68l-6 56h-56z" fill="#cbd5e1"/><path d="M171 32h58M169 46h62M168 60h64M167 190h66M169 204h62M171 218h58" stroke="#94a3b8" stroke-width="3"/>
<rect x="258" y="117" width="13" height="16" rx="3" fill="#94a3b8"/><circle cx="200" cy="125" r="60" fill="#94a3b8"/><circle cx="200" cy="125" r="50" fill="#f8fafc"/>
<path d="M200 82v9M200 159v9M157 125h9M234 125h9" stroke="#475569" stroke-width="5" stroke-linecap="round"/>
<path d="M200 125V97M200 125l21 13" stroke="#1f2937" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="125" r="5" fill="#ef4444"/>
<path d="M216 88l16 22" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>`),

  'Eynək': picture('#fed7aa', '#fecaca', 120, `
<path d="M96 104l-26-22M304 104l26-22" stroke="#111827" stroke-width="10" stroke-linecap="round"/>
<g fill="#e0f2fe" fill-opacity="0.75" stroke="#111827" stroke-width="11"><rect x="92" y="92" width="92" height="76" rx="28"/><rect x="216" y="92" width="92" height="76" rx="28"/></g>
<path d="M184 118q16-15 32 0" fill="none" stroke="#111827" stroke-width="10"/>
<path d="M114 128l18-18M238 128l18-18" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`),

  'Boz şərf': picture('#ccfbf1', '#c7d2fe', 85, `
<path d="M242 92v96" stroke="#6b7280" stroke-width="46"/><path d="M158 206V88a42 42 0 0 1 84 0v14" fill="none" stroke="#9ca3af" stroke-width="46"/>
<path d="M135 172h46M135 186h46M219 158h46M219 172h46" stroke="#f3f4f6" stroke-width="7"/><path d="M135 120h46M219 112h46" stroke="#4b5563" stroke-width="5"/>
<path d="M140 206v13M149 206v13M158 206v13M167 206v13M176 206v13" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
<path d="M224 188v13M233 188v13M242 188v13M251 188v13M260 188v13" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/>`),

  'Laptop adapteri': picture('#ddd6fe', '#bfdbfe', 110, `
<path d="M262 140c70-4 62 60 10 58s-120 24-176-2" fill="none" stroke="#374151" stroke-width="7" stroke-linecap="round"/>
<path d="M138 120C96 116 84 88 96 62" fill="none" stroke="#374151" stroke-width="7" stroke-linecap="round"/>
<rect x="80" y="34" width="32" height="32" rx="6" fill="#1f2937"/><path d="M89 34V20M103 34V20" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
<rect x="76" y="187" width="26" height="16" rx="5" fill="#1f2937"/><rect x="60" y="191" width="18" height="8" rx="3" fill="#fbbf24"/>
<rect x="134" y="80" width="132" height="84" rx="14" fill="#1f2937"/><rect x="134" y="80" width="132" height="14" rx="7" fill="#374151"/>
<text x="200" y="136" font-family="Arial" font-size="28" font-weight="bold" text-anchor="middle" fill="#e5e7eb">65 W</text>`),

  'Qırmızı su qabı': picture('#bbf7d0', '#fef08a', 55, `
<rect x="176" y="24" width="48" height="30" rx="7" fill="#1f2937"/><path d="M186 26a14 12 0 0 1 28 0" fill="none" stroke="#1f2937" stroke-width="7"/>
<path d="M178 54h44c2 18 20 20 20 42v102a20 20 0 0 1-20 20h-44a20 20 0 0 1-20-20V96c0-22 18-24 20-42z" fill="#dc2626"/>
<path d="M172 100v92" stroke="#fca5a5" stroke-width="9" stroke-linecap="round"/><path d="M158 176h84" stroke="#b91c1c" stroke-width="4"/>
<path d="M206 112c13 17 17 24 17 32a17 17 0 0 1-34 0c0-8 4-15 17-32z" fill="#fff" opacity="0.9"/>`),

  'Qəhvəyi pul qabı': picture('#fde68a', '#fbcfe8', 105, `
<g transform="rotate(-5 200 130)"><rect x="132" y="50" width="120" height="70" rx="8" fill="#fff"/><rect x="132" y="50" width="120" height="20" rx="8" fill="#2563eb"/><circle cx="152" cy="86" r="8" fill="#93c5fd"/><path d="M172 82h60M172 92h40" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
<rect x="104" y="92" width="192" height="120" rx="14" fill="#92400e"/><rect x="112" y="100" width="176" height="104" rx="9" fill="none" stroke="#d6a06a" stroke-width="3" stroke-dasharray="8 6"/>
<path d="M300 134h-52a19 19 0 0 0 0 38h52z" fill="#78350f"/><circle cx="252" cy="153" r="7" fill="#fbbf24"/></g>`),

  'Kalkulyator': picture('#a5f3fc', '#d9f99d', 70, `
<rect x="142" y="24" width="116" height="194" rx="14" fill="#1f2937"/><rect x="154" y="38" width="92" height="42" rx="6" fill="#bbf7d0"/>
<text x="239" y="68" font-family="Courier New, monospace" font-size="24" font-weight="bold" text-anchor="end" fill="#14532d">3.14</text>
<g fill="#6b7280"><rect x="154" y="92" width="18" height="12" rx="3"/><rect x="179" y="92" width="18" height="12" rx="3"/><rect x="204" y="92" width="18" height="12" rx="3"/><rect x="228" y="92" width="18" height="12" rx="3"/></g>
<g fill="#e5e7eb"><rect x="154" y="114" width="18" height="18" rx="4"/><rect x="179" y="114" width="18" height="18" rx="4"/><rect x="204" y="114" width="18" height="18" rx="4"/><rect x="154" y="140" width="18" height="18" rx="4"/><rect x="179" y="140" width="18" height="18" rx="4"/><rect x="204" y="140" width="18" height="18" rx="4"/><rect x="154" y="166" width="18" height="18" rx="4"/><rect x="179" y="166" width="18" height="18" rx="4"/><rect x="204" y="166" width="18" height="18" rx="4"/><rect x="154" y="190" width="43" height="16" rx="4"/><rect x="204" y="190" width="18" height="16" rx="4"/></g>
<g fill="#fb923c"><rect x="228" y="114" width="18" height="18" rx="4"/><rect x="228" y="140" width="18" height="18" rx="4"/><rect x="228" y="166" width="18" height="40" rx="4"/></g>`),

  'Qara idman çantası': picture('#fecaca', '#c7d2fe', 130, `
<path d="M146 112c0-86 108-86 108 0" fill="none" stroke="#4b5563" stroke-width="11"/>
<path d="M92 104h216c20 0 28 24 28 58s-8 54-28 54H92c-20 0-28-20-28-54s8-58 28-58z" fill="#1f2937"/>
<path d="M108 104c-14 24-14 88 0 112M292 104c14 24 14 88 0 112" fill="none" stroke="#4b5563" stroke-width="5"/>
<path d="M116 122h168" stroke="#9ca3af" stroke-width="5" stroke-dasharray="7 4"/><rect x="272" y="117" width="18" height="10" rx="4" fill="#fbbf24"/>
<rect x="142" y="142" width="116" height="54" rx="10" fill="#374151"/><path d="M162 169h76" stroke="#ef4444" stroke-width="9" stroke-linecap="round"/>`),
};
