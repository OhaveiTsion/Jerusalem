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
    // Date et heure « murales » de Jérusalem
    function jlmNow(d) {
        const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
            .formatToParts(d).forEach(x => p[x.type] = x.value);
        return new Date(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    }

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
        now = jlmNow(now);                                   // toujours l'heure de Jérusalem, où que soit le téléphone
        const e = eve1(now);
        if (!e) return null;
        // Heure d'allumage : tsét hakokhavim (16:46) ; vendredi avant Chabbat (15:45) ; samedi après la havdala (17:20)
        const wd = now.getDay(), hm = now.getHours() * 60 + now.getMinutes();
        const light = wd === 5 ? 15 * 60 + 45 : wd === 6 ? 17 * 60 + 20 : 16 * 60 + 46;
        const evening = (hm >= light) ? midday(now) : new Date(midday(now).getTime() - DAY);
        const n = Math.round((evening - midday(e)) / DAY) + 1;     // n° du soir en cours
        if (n >= 1 && n <= 8) return { night: n };
        if (n === 9 && hm >= light && now.getHours() < 20) return { night: 8 };    // soir de la fin du 8e jour, jusqu'à 20:00 (pas le lendemain matin)
        const startsIn = Math.round((midday(e) - midday(now)) / DAY);
        if (startsIn >= 0 && startsIn <= 7) return { night: 0, startsIn };
        return null;
    }

    // --- Dessins (originaux, SVG) ---
    const COLORS = ['#7fb2ff', '#ffffff', '#ffd36b', '#ff9fc4', '#9fe3c4', '#c6a8ff', '#ffb38a', '#8fd3ff'];
    function hanoukiaSVG(n) {
        const W = 300, H = 128;
        // 8 coupes sur un arc souriant + chamach au centre ; les bougies s'ajoutent de droite à gauche
        const pos = [];
        for (let i = 0; i < 8; i++) {
            const x = i < 4 ? 34 + i * 28 : 34 + i * 28 + 36;
            const dx = (x - 150) / 116;
            pos.push({ x, y: 62 });                         // les 8 lumières à la même hauteur (halakha) ; seul le chamach est plus haut
        }
        const order = pos.slice().reverse();               // 1re bougie = la plus à droite
        const y0 = pos[0].y + 17, arcY = x => { const t = (x - 30) / 240; return (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * 108 + t * t * y0; };
        const flame = (x, y, delay, big) => {
            const h = big ? 20 : 17, w = big ? 5.5 : 5;
            return `<g class="hk-flame" style="animation-delay:-${delay}s">
                <ellipse class="hk-halo" cx="${x}" cy="${y - h / 2}" rx="${w * 2.2}" ry="${h * 0.9}" fill="url(#hkHalo)"/>
                <g class="hk-tongue"><path d="M${x} ${y - h} C ${x + w + 1} ${y - h / 2}, ${x + w} ${y}, ${x} ${y} C ${x - w} ${y}, ${x - w - 1} ${y - h / 2}, ${x} ${y - h} Z" fill="url(#hkF)"/>
                <ellipse class="hk-core" cx="${x}" cy="${y - 3.5}" rx="1.8" ry="2.6" fill="#fffbe6"/></g></g>`;
        };
        const candle = (x, top, bottom, color, i) => {
            const w = 7, stripes = [];
            for (let yy = top + 4; yy < bottom - 2; yy += 6) stripes.push(`<path d="M${x - w / 2} ${yy + 3} L${x + w / 2} ${yy}" stroke="rgba(255,255,255,.75)" stroke-width="1.6" stroke-linecap="round"/>`);
            return `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${bottom - top}" rx="3" fill="${color}"/>${stripes.join('')}
                <line x1="${x}" y1="${top}" x2="${x}" y2="${top - 2.5}" stroke="#5a4320" stroke-width="1.2"/>`;
        };
        const cups = pos.map(p => `<path d="M${p.x - 8} ${p.y} Q ${p.x} ${p.y + 11} ${p.x + 8} ${p.y} Z" fill="url(#hkGold)"/>
                <ellipse cx="${p.x}" cy="${p.y}" rx="8" ry="2" fill="#ffe58a"/>
                <path d="M${p.x} ${p.y + 6} L${p.x} ${arcY(p.x)}" stroke="#e8b90c" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="${p.x}" cy="${(p.y + 6 + arcY(p.x)) / 2}" r="2.4" fill="#ffe27a"/>`).join('');
        let lit = '';
        for (let i = 0; i < n; i++) {
            const p = order[i];
            lit += candle(p.x, p.y - 24, p.y + 1, COLORS[i], i) + flame(p.x, p.y - 26, (i * 0.37) % 1.3);
        }
        const cx = 150, cy = 36;                            // chamach
        const shamach = `<path d="M${cx - 10} ${cy} Q ${cx} ${cy + 13} ${cx + 10} ${cy} Z" fill="url(#hkGold)"/><ellipse cx="${cx}" cy="${cy}" rx="10" ry="2.4" fill="#ffe58a"/>
            <path d="M${cx} ${cy + 7} L${cx} 104" stroke="#e8b90c" stroke-width="4" stroke-linecap="round"/>`
            + (n > 0 ? candle(cx, cy - 27, cy + 1, '#ffffff', 9) + flame(cx, cy - 29, .5, true) : '');
        // arc qui porte les coupes
        const arc = `<path d="M30 ${y0} Q 150 108 270 ${y0}" stroke="url(#hkGold)" stroke-width="5" fill="none" stroke-linecap="round"/>
            <circle cx="30" cy="${y0}" r="3.5" fill="#ffe27a"/><circle cx="270" cy="${y0}" r="3.5" fill="#ffe27a"/>`;
        // pied avec un petit Maguen David
        const base = `<path d="M150 92 L150 104" stroke="#e8b90c" stroke-width="5"/>
            <path d="M118 120 Q 150 96 182 120 Z" fill="url(#hkGold)"/><rect x="112" y="118" width="76" height="7" rx="3.5" fill="url(#hkGold)"/>
            <g transform="translate(150 113) scale(.55)" fill="none" stroke="#0f34a1" stroke-width="2.4" stroke-linejoin="round">
              <path d="M0 -9 L7.8 4.5 L-7.8 4.5 Z"/><path d="M0 9 L7.8 -4.5 L-7.8 -4.5 Z"/></g>`;
        // petites étincelles qui scintillent (seulement quand c'est allumé)
        const spark = (x, y, r, d) => `<path class="hk-spark" style="animation-delay:-${d}s" d="M${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z" fill="#ffe58a"/>`;
        const sparks = n > 0 ? spark(18, 26, 5, 0) + spark(282, 22, 4, .8) + spark(62, 10, 3.5, 1.6) + spark(240, 8, 3.5, .4) + spark(110, 4, 3, 1.2) + spark(196, 30, 3, 2) : '';
        return `<svg viewBox="0 -14 ${W} ${H + 14}" class="hk-svg" role="img" aria-label="Hanoukia">
            <defs>
              <linearGradient id="hkGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#f1c40f"/><stop offset="1" stop-color="#c99700"/></linearGradient>
              <radialGradient id="hkF" cx="50%" cy="75%" r="70%"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffbf3a"/><stop offset="1" stop-color="#ff7a1a"/></radialGradient>
              <radialGradient id="hkHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd34d" stop-opacity=".55"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>
            </defs>
            ${sparks}${arc}${cups}${base}${shamach}${lit}
        </svg>`;
    }
    // Variante « comme à la syna » : argent ciselé, bras en crosse qui convergent au centre,
    // coupes en vase avec collerette de feuilles et verres d'huile ; chamach plus bas, au centre (comme l'original).
    function hanoukiaSynaSVG(n) {
        const W = 300, H = 132, cy = 44;                          // cy = haut des coupes (8 lumières alignées)
        const xs = []; for (let i = 0; i < 8; i++) xs.push(i < 4 ? 34 + i * 30 : 56 + i * 30);   // symétrique autour du chamach (x = 150)
        const order = xs.slice().reverse();                          // 1re lumière = la plus à droite
        const flame = (x, y, d) => `<g class="hk-flame" style="animation-delay:-${d}s">
            <ellipse class="hk-halo" cx="${x}" cy="${y - 8}" rx="10" ry="15" fill="url(#syHalo)"/>
            <g class="hk-tongue"><path d="M${x} ${y - 18} C ${x + 5.5} ${y - 8}, ${x + 4.5} ${y}, ${x} ${y} C ${x - 4.5} ${y}, ${x - 5.5} ${y - 8}, ${x} ${y - 18} Z" fill="url(#syF)"/>
            <ellipse class="hk-core" cx="${x}" cy="${y - 3}" rx="1.6" ry="2.4" fill="#fffbe6"/></g></g>`;
        // verre d'huile posé sur la coupe
        const glass = (x, top, lit, d) => `<path d="M${x - 6.5} ${top} L${x + 6.5} ${top} L${x + 5.5} ${top + 13} L${x - 5.5} ${top + 13} Z" fill="rgba(230,240,255,.28)" stroke="rgba(255,255,255,.75)" stroke-width="1"/>
            ${lit ? `<path d="M${x - 6} ${top + 5} L${x + 6} ${top + 5} L${x + 5.5} ${top + 13} L${x - 5.5} ${top + 13} Z" fill="#f2c230" opacity=".95"/>
            <line x1="${x}" y1="${top + 5}" x2="${x}" y2="${top + 1}" stroke="#5a4320" stroke-width="1.1"/>${flame(x, top + 1, d)}` : ''}
            <line x1="${x - 4.5}" y1="${top + 2}" x2="${x - 4}" y2="${top + 11}" stroke="rgba(255,255,255,.7)" stroke-width="1"/>`;
        // coupe en forme de vase ciselé + collerette de feuilles
        const cup = (x, y, k = 1) => `<path d="M${x - 8 * k} ${y} C ${x - 10 * k} ${y + 7 * k}, ${x - 4 * k} ${y + 11 * k}, ${x - 2.5 * k} ${y + 15 * k} L${x + 2.5 * k} ${y + 15 * k} C ${x + 4 * k} ${y + 11 * k}, ${x + 10 * k} ${y + 7 * k}, ${x + 8 * k} ${y} Z" fill="url(#sySil)" stroke="#6f7a8c" stroke-width=".7"/>
            <path d="M${x - 5 * k} ${y + 4 * k} q ${2.5 * k} ${3 * k} ${5 * k} 0 q ${2.5 * k} ${-3 * k} ${5 * k} 0" stroke="#7e8899" stroke-width=".8" fill="none"/>
            <rect x="${x - 9 * k}" y="${y - 2}" width="${18 * k}" height="3" rx="1.5" fill="#e9edf3"/>
            <path d="M${x - 13 * k} ${y + 17 * k} q ${3 * k} ${-4 * k} ${6.5 * k} ${-1.5 * k} q ${3 * k} ${-3 * k} ${6.5 * k} 0 q ${3.5 * k} ${-3 * k} ${6.5 * k} 0 q ${3.5 * k} ${-2.5 * k} ${6.5 * k} ${1.5 * k} q ${-6 * k} ${3.5 * k} ${-13 * k} ${2.5 * k} q ${-7 * k} ${1 * k} ${-13 * k} ${-2.5 * k} Z" fill="url(#sySil)" stroke="#6f7a8c" stroke-width=".6"/>`;
        // bras en crosse : de chaque coupe, ils descendent puis se rejoignent au centre
        const hubY = 96;
        const arms = xs.map(x => {
            const sx = x < 150 ? 1 : -1, top = cy + 20;
            return `<path d="M${x} ${top} C ${x} ${top + 22}, ${x + sx * 10} ${hubY}, ${150 - sx * 4} ${hubY - 1}" stroke="url(#sySilH)" stroke-width="3.4" fill="none" stroke-linecap="round"/>
                    <circle cx="${x}" cy="${top + 3}" r="2.3" fill="#e9edf3" stroke="#7e8899" stroke-width=".6"/>`;
        }).join('');
        let cups = '', lights = '';
        xs.forEach(x => { cups += cup(x, cy); });
        xs.forEach(x => { const i = order.indexOf(x); lights += glass(x, cy - 15, i < n, (i * 0.37) % 1.3); });
        // tronc ciselé, court, et pied à volutes
        const trunk = `<path d="M146 ${hubY - 4} h8 v6 q6 3 0 6 v4 q8 4 0 8 h-8 q-8 -4 0 -8 v-4 q-6 -3 0 -6 Z" fill="url(#sySil)" stroke="#6f7a8c" stroke-width=".7"/>
            <path d="M150 ${hubY + 20} C 132 ${hubY + 22}, 118 ${hubY + 24}, 108 ${hubY + 32} q -4 3 2 3 C 122 ${hubY + 30}, 136 ${hubY + 28}, 150 ${hubY + 28} C 164 ${hubY + 28}, 178 ${hubY + 30}, 190 ${hubY + 35} q 6 0 2 -3 C 182 ${hubY + 24}, 168 ${hubY + 22}, 150 ${hubY + 20} Z" fill="url(#sySil)" stroke="#6f7a8c" stroke-width=".7"/>
            <circle cx="108" cy="${hubY + 34}" r="3" fill="#e9edf3"/><circle cx="192" cy="${hubY + 34}" r="3" fill="#e9edf3"/>`;
        // chamach : plus bas, au centre, sur le tronc (comme à la syna)
        // chamach : au centre, plus haut que les 8 lumières, sur une tige qui part du tronc
        const shY = cy - 18;
        const sh = `<path d="M150 ${hubY - 4} L150 ${shY + 14}" stroke="url(#sySilV)" stroke-width="4" stroke-linecap="round"/>
            <circle cx="150" cy="${(hubY + shY) / 2 + 4}" r="3" fill="#e9edf3" stroke="#7e8899" stroke-width=".6"/>
            ${cup(150, shY, .85)}${glass(150, shY - 15, n > 0, .5)}`;
        const spark = (x, y, r, d) => `<path class="hk-spark" style="animation-delay:-${d}s" d="M${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z" fill="#ffe58a"/>`;
        const sparks = n > 0 ? spark(16, 30, 5, 0) + spark(286, 26, 4, .8) + spark(70, 6, 3.5, 1.6) + spark(232, 4, 3.5, .4) + spark(150, 2, 3, 1.2) : '';
        return `<svg viewBox="0 -26 ${W} ${H + 26}" class="hk-svg" role="img" aria-label="Hanoukia">
            <defs>
              <linearGradient id="sySil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcfe"/><stop offset=".45" stop-color="#cfd6e0"/><stop offset="1" stop-color="#8e98a8"/></linearGradient>
              <linearGradient id="sySilH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe5ee"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#aab3c1"/></linearGradient>
              <linearGradient id="sySilV" x1="0" y1="0" x2="1" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#aab3c1"/></linearGradient>
              <radialGradient id="syF" cx="50%" cy="75%" r="70%"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffbf3a"/><stop offset="1" stop-color="#ff7a1a"/></radialGradient>
              <radialGradient id="syHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd34d" stop-opacity=".55"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>
            </defs>
            ${sparks}${arms}${cups}${lights}${trunk}${sh}
        </svg>`;
    }
    const toupieSVG = `<svg viewBox="0 0 60 84" class="hk-side hk-toupie" aria-hidden="true">
        <defs><linearGradient id="hkTp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8def"/><stop offset="1" stop-color="#2a4fc4"/></linearGradient></defs>
        <rect x="26" y="2" width="8" height="15" rx="4" fill="#f1c40f"/>
        <path d="M12 17 H48 Q52 17 52 21 V42 Q52 48 47 54 L33 74 Q30 78 27 74 L13 54 Q8 48 8 42 V21 Q8 17 12 17 Z" fill="url(#hkTp)" stroke="#f1c40f" stroke-width="2.5"/>
        <path d="M14 22 Q14 20 17 20 H22" stroke="rgba(255,255,255,.6)" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <text x="30" y="44" text-anchor="middle" font-size="21" font-weight="800" fill="#ffe27a" font-family="Arial, sans-serif">נ</text></svg>`;
    // Fiole d'huile : cruche en métal dorée martelée (corps en poire, long col évasé, bouchon à bouton, cordelette nouée, anse, frise gravée avec une petite ménora)
    const fioleSVG = `<svg viewBox="0 0 60 84" class="hk-side hk-fiole" aria-hidden="true">
        <defs><linearGradient id="hkFl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset=".3" stop-color="#fff1a8"/><stop offset=".6" stop-color="#f1c40f"/><stop offset="1" stop-color="#9a6f00"/></linearGradient></defs>
        <path d="M34.5 19 C 46 17, 50 24, 47 34 C 45 41, 43 44, 42 47" stroke="#d9a916" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M23 13 H37 L35 17 Q34.5 19 34.5 22 V31 C 35 38, 48 44, 48 58 C 48 69, 41 74, 30 74 C 19 74, 12 69, 12 58 C 12 44, 25 38, 25.5 31 V22 Q25.5 19 25 17 Z" fill="url(#hkFl)" stroke="#8a6508" stroke-width="1" stroke-linejoin="round"/>
        <path d="M23 74 L21.5 78.5 H38.5 L37 74 Z" fill="url(#hkFl)" stroke="#8a6508" stroke-width=".8"/>
        <path d="M25.5 13 L26.5 8 H33.5 L34.5 13 Z" fill="url(#hkFl)" stroke="#8a6508" stroke-width=".8"/>
        <circle cx="30" cy="6" r="2.3" fill="#ffe58a" stroke="#8a6508" stroke-width=".8"/>
        <path d="M25.3 25 Q30 27 34.7 25" stroke="#f6efe0" stroke-width="1.9" fill="none"/>
        <path d="M34.7 25 q3 .5 2.4 3.4 q-1.6 2 -2.8 -.6 M35 26 q-.5 3 1 5" stroke="#f6efe0" stroke-width="1.4" fill="none"/>
        <path d="M17 49 Q30 44.5 43 49" stroke="#9a7410" stroke-width=".9" fill="none"/>
        <path d="M14 66 Q30 70.5 46 66" stroke="#9a7410" stroke-width=".9" fill="none"/>
        <g stroke="#8a6508" stroke-width=".85" fill="none" stroke-linecap="round"><path d="M30 54 V62 M26.5 62 H33.5"/><path d="M24 54 Q24 59 30 59 Q36 59 36 54"/><path d="M26 54 Q26 57.5 30 57.5 Q34 57.5 34 54"/><path d="M28 54 Q28 56 30 56 Q32 56 32 54"/></g><circle cx="19" cy="52" r=".65" fill="#a8820c" opacity=".55"/><circle cx="41" cy="52" r=".65" fill="#a8820c" opacity=".55"/><circle cx="16" cy="60" r=".65" fill="#a8820c" opacity=".55"/><circle cx="44" cy="60" r=".65" fill="#a8820c" opacity=".55"/><circle cx="18" cy="68" r=".65" fill="#a8820c" opacity=".55"/><circle cx="42" cy="68" r=".65" fill="#a8820c" opacity=".55"/><circle cx="24" cy="47" r=".65" fill="#a8820c" opacity=".55"/><circle cx="36" cy="47" r=".65" fill="#a8820c" opacity=".55"/><circle cx="30" cy="72" r=".65" fill="#a8820c" opacity=".55"/><circle cx="25" cy="70" r=".65" fill="#a8820c" opacity=".55"/><circle cx="35" cy="70" r=".65" fill="#a8820c" opacity=".55"/>
        <path d="M17 50 Q19.5 43 25 39.5" stroke="rgba(255,255,255,.95)" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

    const TXT = {
        fr: { night: n => `${n === 1 ? '1ᵉʳ' : n + 'ᵉ'} soir`, soon: d => d === 0 ? 'Hanouka commence ce soir' : d === 1 ? 'Hanouka commence demain soir' : `Hanouka commence dans ${d} jours`, sameach: 'Hanouka Saméa\'h !' },
        he: { night: n => `נר ${['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני'][n]}`, soon: d => d === 0 ? 'חנוכה מתחיל הערב' : d === 1 ? 'חנוכה מתחיל מחר בערב' : `חנוכה מתחיל בעוד ${d} ימים`, sameach: 'חנוכה שמח!' }
    };

    function render() {
        const box = document.getElementById('fete-deco');
        if (!box) return;
        const st = hanoukaState(new Date());
        if (!st) { box.innerHTML = ''; box.style.display = 'none'; return; }
        const lang = (document.documentElement.lang === 'he') ? 'he' : 'fr', t = TXT[lang];
        const cap = st.night > 0 ? `${t.night(st.night)} · ${t.sameach}` : t.soon(st.startsIn);
        box.style.display = '';
        box.innerHTML = `<div class="hk-row">${toupieSVG}${(new URLSearchParams(location.search).get('style') === 'doree' ? hanoukiaSVG : hanoukiaSynaSVG)(st.night)}${fioleSVG}</div><div class="hk-cap">${cap}</div>`;
    }

    const css = `
        #fete-deco { margin: -4px 0 10px; text-align: center; position: relative; }
        #fete-deco .hk-row { display: flex; align-items: flex-end; justify-content: center; gap: 4px; }
        #fete-deco .hk-svg { width: min(70vw, 280px); height: auto; filter: drop-shadow(0 2px 6px rgba(0,0,0,.25)); }
        #fete-deco .hk-side { width: min(9vw, 36px); height: auto; margin-bottom: 6px; filter: drop-shadow(0 2px 4px rgba(0,0,0,.3)); }
        #fete-deco .hk-toupie { transform: rotate(-12deg); }
        #fete-deco .hk-fiole { transform: rotate(8deg); }
        #fete-deco .hk-cap { color: #f1c40f; font-weight: 800; font-size: 13px; letter-spacing: .3px; margin-top: 2px; }
        #fete-deco .hk-flame > * { transform-box: fill-box; transform-origin: 50% 100%; }
        #fete-deco .hk-tongue { animation: hkDance 1.9s ease-in-out infinite; animation-delay: inherit; }
        #fete-deco .hk-halo { transform-origin: 50% 60%; animation: hkGlow 2.6s ease-in-out infinite alternate; animation-delay: inherit; }
        #fete-deco .hk-core { transform-box: fill-box; transform-origin: 50% 50%; animation: hkCore 1.2s ease-in-out infinite alternate; animation-delay: inherit; }
        @keyframes hkDance { 0% { transform: rotate(-4deg) scale(1, 1) } 18% { transform: rotate(4deg) scale(.9, 1.22) } 36% { transform: rotate(-2deg) scale(1.06, .9) } 55% { transform: rotate(5deg) scale(.9, 1.28) } 72% { transform: rotate(-5deg) scale(1.02, .97) } 88% { transform: rotate(2deg) scale(.94, 1.16) } 100% { transform: rotate(-4deg) scale(1, 1) } }
        @keyframes hkGlow { 0% { transform: scale(.85); opacity: .55 } 40% { transform: scale(1.1); opacity: 1 } 70% { transform: scale(.95); opacity: .75 } 100% { transform: scale(1.18); opacity: .95 } }
        @keyframes hkCore { 0% { opacity: .7; transform: scale(.85, .9) } 100% { opacity: 1; transform: scale(1.1, 1.15) } }
        #fete-deco .hk-spark { transform-box: fill-box; transform-origin: center; animation: hkTw 2.4s ease-in-out infinite; }
        @keyframes hkTw { 0%, 100% { transform: scale(.4); opacity: .2 } 50% { transform: scale(1); opacity: 1 } }
        #fete-deco .hk-toupie { animation: hkSpin 3.5s ease-in-out infinite alternate; }
        @keyframes hkSpin { 0% { transform: rotate(-14deg) } 100% { transform: rotate(-4deg) } }
        @media (prefers-reduced-motion: reduce) { #fete-deco .hk-tongue, #fete-deco .hk-halo, #fete-deco .hk-core, #fete-deco .hk-spark, #fete-deco .hk-toupie { animation: none; } }`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    window.FETES = { render, hanoukaState };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
    // suit le changement de langue du site, et passe au soir suivant sans recharger
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    setInterval(render, 5 * 60 * 1000);
})();
