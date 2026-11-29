/* Décor de fête automatique — Hanouka : hanoukia qui s'allume soir après soir, toupie et fiole d'huile.
   Affiché 7 jours avant le 1er soir et jusqu'à la fin du 8e jour.
   Aperçu forcé : ?hanouka=0..8 (0 = avant la fête). */
(function () {
    const DAY = 864e5;
    const heb = d => {
        const parts = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' }).formatToParts(d);
        return { day: +parts.find(p => p.type === 'day').value, month: parts.find(p => p.type === 'month').value };
    };
    const midday = d => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);

    // Date civile du 24 Kislev le plus proche (veille du 1er soir)
    function eve1(now) {
        for (let k = -60; k <= 330; k++) {
            const d = new Date(midday(now).getTime() + k * DAY), h = heb(d);
            if (h.month === 'Kislev' && h.day === 24) {
                if (k >= -20) return d;          // pas plus de ~20 jours après le début
            }
        }
        return null;
    }

    // État : null (pas de décor), ou { night: 0..8, startsIn: jours avant le 1er soir }
    function hanoukaState(now) {
        const q = new URLSearchParams(location.search).get('hanouka');
        if (q !== null && /^[0-8]$/.test(q)) return { night: +q, startsIn: +q ? 0 : 3, preview: true };
        const e = eve1(now);
        if (!e) return null;
        // Le soir commence vers 16h30 en hiver : avant, on est encore sur le soir précédent
        const evening = (now.getHours() * 60 + now.getMinutes() >= 16 * 60 + 30) ? midday(now) : new Date(midday(now).getTime() - DAY);
        const n = Math.round((evening - midday(e)) / DAY) + 1;     // n° du soir en cours
        if (n >= 1 && n <= 8) return { night: n };
        if (n === 9 && now.getHours() < 20) return { night: 8 };    // 8e jour
        const startsIn = Math.round((midday(e) - midday(now)) / DAY);
        if (startsIn >= 0 && startsIn <= 7) return { night: 0, startsIn };
        return null;
    }

    // --- Dessins (originaux, SVG) ---
    function hanoukiaSVG(n) {
        const W = 300, H = 118, baseY = 92, cups = [], cand = [];
        // 8 branches + chamach au centre (plus haut). Les bougies s'ajoutent de droite à gauche.
        const xs = [];
        for (let i = 0; i < 8; i++) xs.push(i < 4 ? 30 + i * 29 : 30 + i * 29 + 32);
        const xr = xs.slice().reverse();                 // ordre d'ajout : de droite à gauche
        const flame = (x, y, delay, big) => `<g class="hk-flame" style="animation-delay:${delay}s"><path d="M${x} ${y - (big ? 17 : 15)} C ${x + 6} ${y - 8}, ${x + 4} ${y}, ${x} ${y} C ${x - 4} ${y}, ${x - 6} ${y - 8}, ${x} ${y - (big ? 17 : 15)} Z" fill="url(#hkF)"/><circle cx="${x}" cy="${y - 4}" r="1.6" fill="#fff8dc"/></g>`;
        xs.forEach(x => cups.push(`<rect x="${x - 8}" y="58" width="16" height="6" rx="2" fill="#f1c40f"/><line x1="${x}" y1="64" x2="${x}" y2="74" stroke="#f1c40f" stroke-width="2.5"/>`));
        for (let i = 0; i < n; i++) {
            const x = xr[i];
            cand.push(`<rect x="${x - 4}" y="36" width="8" height="22" rx="2" fill="#eaf2ff" stroke="#b9cff5" stroke-width=".8"/>${flame(x, 35, (i * 0.37) % 1.3)}`);
        }
        const cx = 150;   // chamach
        const shamach = `<rect x="${cx - 9}" y="40" width="18" height="6" rx="2" fill="#f1c40f"/><line x1="${cx}" y1="46" x2="${cx}" y2="74" stroke="#f1c40f" stroke-width="3"/>`
            + (n > 0 ? `<rect x="${cx - 4.5}" y="16" width="9" height="24" rx="2" fill="#eaf2ff" stroke="#b9cff5" stroke-width=".8"/>${flame(cx, 15, .5, true)}` : '');
        return `<svg viewBox="0 0 ${W} ${H}" class="hk-svg" role="img" aria-label="Hanoukia">
            <defs><radialGradient id="hkF" cx="50%" cy="70%" r="70%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".55" stop-color="#ffb52e"/><stop offset="1" stop-color="#ff6a00"/></radialGradient>
            <radialGradient id="hkG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd34d" stop-opacity=".55"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient></defs>
            ${n > 0 ? `<ellipse cx="150" cy="40" rx="${60 + n * 12}" ry="34" fill="url(#hkG)"/>` : ''}
            <rect x="22" y="72" width="256" height="6" rx="3" fill="#f1c40f"/>
            <path d="M150 78 L150 ${baseY} M128 ${baseY + 8} Q150 ${baseY - 2} 172 ${baseY + 8} Z" stroke="#f1c40f" stroke-width="4" fill="#f1c40f"/>
            <rect x="120" y="${baseY + 7}" width="60" height="6" rx="3" fill="#f1c40f"/>
            ${cups.join('')}${shamach}${cand.join('')}
        </svg>`;
    }
    const toupieSVG = `<svg viewBox="0 0 60 80" class="hk-side hk-toupie" aria-hidden="true">
        <rect x="26" y="2" width="8" height="16" rx="3" fill="#f1c40f"/>
        <path d="M10 18 H50 V44 L30 76 L10 44 Z" fill="#2f5bd3" stroke="#f1c40f" stroke-width="3" stroke-linejoin="round"/>
        <text x="30" y="40" text-anchor="middle" font-size="20" font-weight="700" fill="#f1c40f" font-family="Arial, sans-serif">נ</text></svg>`;
    const fioleSVG = `<svg viewBox="0 0 60 80" class="hk-side hk-fiole" aria-hidden="true">
        <rect x="22" y="6" width="16" height="6" rx="2" fill="#f1c40f"/>
        <path d="M24 12 H36 V22 C 50 28, 52 44, 48 58 C 45 70, 15 70, 12 58 C 8 44, 10 28, 24 22 Z" fill="#2f5bd3" stroke="#f1c40f" stroke-width="3"/>
        <path d="M16 46 C 22 42, 38 42, 44 46 C 44 60, 16 60, 16 46 Z" fill="#f1c40f" opacity=".85"/>
        <path d="M40 30 C 46 34, 46 40, 44 44" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></svg>`;

    const TXT = {
        fr: { night: n => n === 8 ? 'Hanouka · 8ᵉ soir' : `Hanouka · ${n === 1 ? '1ᵉʳ' : n + 'ᵉ'} soir`, soon: d => d === 0 ? 'Hanouka commence ce soir' : d === 1 ? 'Hanouka commence demain soir' : `Hanouka commence dans ${d} jours`, sameach: 'Hanouka Saméa\'h !' },
        he: { night: n => `חנוכה · נר ${['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני'][n]}`, soon: d => d === 0 ? 'חנוכה מתחיל הערב' : d === 1 ? 'חנוכה מתחיל מחר בערב' : `חנוכה מתחיל בעוד ${d} ימים`, sameach: 'חנוכה שמח!' }
    };

    function render() {
        const box = document.getElementById('fete-deco');
        if (!box) return;
        const st = hanoukaState(new Date());
        if (!st) { box.innerHTML = ''; box.style.display = 'none'; return; }
        const lang = (document.documentElement.lang === 'he') ? 'he' : 'fr', t = TXT[lang];
        const cap = st.night > 0 ? `${t.night(st.night)} · ${t.sameach}` : t.soon(st.startsIn);
        box.style.display = '';
        box.innerHTML = `<div class="hk-row">${toupieSVG}${hanoukiaSVG(st.night)}${fioleSVG}</div><div class="hk-cap">${cap}</div>`;
    }

    const css = `
        #fete-deco { margin: -4px 0 10px; text-align: center; position: relative; }
        #fete-deco .hk-row { display: flex; align-items: flex-end; justify-content: center; gap: 4px; }
        #fete-deco .hk-svg { width: min(68vw, 270px); height: auto; filter: drop-shadow(0 2px 6px rgba(0,0,0,.25)); }
        #fete-deco .hk-side { width: min(9vw, 36px); height: auto; margin-bottom: 6px; filter: drop-shadow(0 2px 4px rgba(0,0,0,.3)); }
        #fete-deco .hk-toupie { transform: rotate(-12deg); }
        #fete-deco .hk-fiole { transform: rotate(8deg); }
        #fete-deco .hk-cap { color: #f1c40f; font-weight: 800; font-size: 13px; letter-spacing: .3px; margin-top: 2px; }
        #fete-deco .hk-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: hkFlick 1.4s ease-in-out infinite alternate; }
        @keyframes hkFlick { 0% { transform: scale(1, 1) rotate(-2deg); opacity: .95 } 50% { transform: scale(.92, 1.08) rotate(2deg); opacity: 1 } 100% { transform: scale(1.04, .95) rotate(-1deg); opacity: .9 } }
        @media (prefers-reduced-motion: reduce) { #fete-deco .hk-flame { animation: none; } }`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    window.FETES = { render, hanoukaState };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
    // suit le changement de langue du site, et passe au soir suivant sans recharger
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    setInterval(render, 5 * 60 * 1000);
})();
