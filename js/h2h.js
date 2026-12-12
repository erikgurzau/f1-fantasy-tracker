// ── HEAD-TO-HEAD ──────────────────────────────────────────
// Depends on: common.js, data.js

let h2hPlayerA = null;
let h2hPlayerB = null;
let h2hZoomCum = 'fit'; // 'fit' | '1x' | '2x' | 'max'
let h2hZoomGap = 'fit';
let h2hPosMode = 'general'; // 'general' | 'round'
let h2hRenderContext = null;
let h2hWrapId = 'h2h-wrap';

function renderH2H(context = null, wrapId = 'h2h-wrap') {
    if (wrapId === 'h2h-wrap') h2hRenderContext = null;
    else if (context) h2hRenderContext = context;
    h2hWrapId = wrapId;
    const wrap = document.getElementById(h2hWrapId);
    if (!wrap) return;
    const players = h2hRenderContext?.players ?? league().players;
    const doneRounds = h2hRounds();
    if (!doneRounds.length) {
        wrap.innerHTML = `<div class="stats-empty label">NO_DATA_YET</div>`;
        return;
    }
    if (players.length < 2) {
        wrap.innerHTML = `<div class="stats-empty label">NEED AT LEAST 2 PLAYERS</div>`;
        return;
    }

    // Default selection
    if (!players.some(p => p.code === h2hPlayerA)) h2hPlayerA = players[0].code;
    if (!players.some(p => p.code === h2hPlayerB) || h2hPlayerB === h2hPlayerA) {
        h2hPlayerB = players.find(p => p.code !== h2hPlayerA)?.code ?? players[0].code;
    }

    const pA = players.find(p => p.code === h2hPlayerA);
    const pB = players.find(p => p.code === h2hPlayerB);

    wrap.innerHTML = `
        ${buildH2HSelector(players)}
        ${pA && pB ? `<div class="h2h-content">${buildH2HContent(pA, pB, doneRounds)}</div>` : ''}
    `;
}

function h2hPlayers() { return h2hRenderContext?.players ?? league().players; }
function h2hRounds() {
    const rounds = h2hRenderContext?.rounds ?? REG.rounds;
    return rounds.filter(r => h2hRenderContext
        ? (h2hRenderContext.isRoundComplete(r) || h2hRenderContext.isRoundPartial(r))
        : (isRoundComplete(r) || isRoundPartial(r)));
}

function buildH2HSelector(players) {
    const ddA = `h2h-dd-a-${h2hWrapId}`;
    const ddB = `h2h-dd-b-${h2hWrapId}`;
    function dropdownOpts(list, selectedCode, slot) {
        return list.map(p => `
            <div class="h2h-opt${p.code === selectedCode ? ' h2h-opt--active' : ''}"
                 onclick="setH2HPlayer('${slot}','${p.code}');closeH2HDropdown()">
                <span>${p.code}</span>
                <span class="h2h-opt-name muted">${p.name}</span>
            </div>`).join('');
    }

    const listA = players.filter(p => p.code !== h2hPlayerB);
    const listB = players.filter(p => p.code !== h2hPlayerA);
    const pA    = players.find(p => p.code === h2hPlayerA);
    const pB    = players.find(p => p.code === h2hPlayerB);

    return `
        <div class="h2h-selector">
            <div class="h2h-selector-player">
                <div class="label mb-1 accent">PLAYER A</div>
                <div class="h2h-dropdown" id="${ddA}">
                    <button class="h2h-dd-btn" onclick="toggleH2HDropdown('${ddA}')">
                        <span>${pA ? pA.code : '—'}</span>
                        <span class="h2h-opt-name muted">${pA ? pA.name : ''}</span>
                        <i class="bi bi-chevron-down h2h-dd-chevron"></i>
                    </button>
                    <div class="h2h-dd-list">${dropdownOpts(listA, h2hPlayerA, 'A')}</div>
                </div>
            </div>
            <div class="h2h-vs pt-4">VS</div>
            <div class="h2h-selector-player">
                <div class="label mb-1 warn">PLAYER B</div>
                <div class="h2h-dropdown" id="${ddB}">
                    <button class="h2h-dd-btn" onclick="toggleH2HDropdown('${ddB}')">
                        <span>${pB ? pB.code : '—'}</span>
                        <span class="h2h-opt-name muted">${pB ? pB.name : ''}</span>
                        <i class="bi bi-chevron-down h2h-dd-chevron"></i>
                    </button>
                    <div class="h2h-dd-list">${dropdownOpts(listB, h2hPlayerB, 'B')}</div>
                </div>
            </div>
        </div>`;
}

function toggleH2HDropdown(id) {
    document.querySelectorAll('.h2h-dropdown').forEach(d => {
        if (d.id !== id) d.classList.remove('open');
    });
    document.getElementById(id)?.classList.toggle('open');
}

function closeH2HDropdown() {
    document.querySelectorAll('.h2h-dropdown').forEach(d => d.classList.remove('open'));
}

document.addEventListener('click', e => {
    if (!e.target.closest('.h2h-dropdown')) closeH2HDropdown();
}, true);

function setH2HPlayer(slot, code) {
    if (slot === 'A') h2hPlayerA = code;
    else              h2hPlayerB = code;
    renderH2H(h2hRenderContext, h2hWrapId);
}

function setH2HZoom(chart, level) {
    if (chart === 'cum') h2hZoomCum = level;
    else                 h2hZoomGap = level;
    // Re-render only the content section, not the whole selector
    const pA = h2hPlayers().find(p => p.code === h2hPlayerA);
    const pB = h2hPlayers().find(p => p.code === h2hPlayerB);
    const doneRounds = h2hRounds();
    const wrap = document.getElementById(h2hWrapId);
    if (!wrap || !pA || !pB) return;
    // Only replace the content div, keep selector intact
    const content = wrap.querySelector('.h2h-content');
    if (content) content.outerHTML = `<div class="h2h-content">${buildH2HContent(pA, pB, doneRounds)}</div>`;
}

function setH2HPosMode(mode) {
    h2hPosMode = mode;
    const pA = h2hPlayers().find(p => p.code === h2hPlayerA);
    const pB = h2hPlayers().find(p => p.code === h2hPlayerB);
    const doneRounds = h2hRounds();
    const wrap = document.getElementById(h2hWrapId);
    if (!wrap || !pA || !pB) return;
    const content = wrap.querySelector('.h2h-content');
    if (content) content.outerHTML = `<div class="h2h-content">${buildH2HContent(pA, pB, doneRounds)}</div>`;
}

function buildH2HContent(pA, pB, rounds) {
    if (!rounds.length) {
        return `<div class="stats-empty label">NO_DATA_YET</div>`;
    }

    const COL_A = '#58a6ff';
    const COL_B = '#e3b341';

    let winsA = 0, winsB = 0, draws = 0;
    rounds.forEach(r => {
        const ptA = pA.rounds[r.id]?.pts ?? null;
        const ptB = pB.rounds[r.id]?.pts ?? null;
        if (ptA === null || ptB === null) return;
        if (ptA > ptB) winsA++;
        else if (ptB > ptA) winsB++;
        else draws++;
    });

    return `
        ${buildH2HScoreboard(pA, pB, winsA, winsB, draws, COL_A, COL_B)}
        ${buildH2HCumulativeChart(pA, pB, rounds, COL_A, COL_B)}
        ${buildH2HGapChart(pA, pB, rounds, COL_A, COL_B)}
        ${buildH2HPositionChart(pA, pB, rounds, COL_A, COL_B)}
        ${buildH2HRoundTable(pA, pB, rounds, COL_A, COL_B)}
    `;
}

// ── Scoreboard banner ────────────────────────────────────
function buildH2HScoreboard(pA, pB, winsA, winsB, draws, colA, colB) {
    const leader    = winsA > winsB ? pA : winsB > winsA ? pB : null;
    const leaderCol = winsA > winsB ? colA : colB;
    const total     = winsA + winsB + draws || 1;

    return `
        <div class="label mb-2"><i class="bi bi-people me-2"></i>HEAD_TO_HEAD</div>
        <div class="stats-card h2h-scoreboard">
            <div class="h2h-score-side">
                <div class="h2h-score-code" style="color:${colA}">${pA.code}</div>
                <div class="h2h-score-num" style="color:${colA}">${winsA}</div>
            </div>
            <div class="h2h-score-center">
                <div class="h2h-score-draws">${draws} DRAW${draws !== 1 ? 'S' : ''}</div>
                <div class="h2h-score-bar">
                    <div class="h2h-bar-a" style="width:${(winsA/total*100).toFixed(1)}%;background:${colA}"></div>
                    <div class="h2h-bar-b" style="width:${(winsB/total*100).toFixed(1)}%;background:${colB}"></div>
                </div>
                ${leader ? `<div class="label mt-2" style="color:${leaderCol}">${leader.code} LEADS</div>` : `<div class="label mt-2">TIED</div>`}
            </div>
            <div class="h2h-score-side h2h-score-side--right">
                <div class="h2h-score-code" style="color:${colB}">${pB.code}</div>
                <div class="h2h-score-num" style="color:${colB}">${winsB}</div>
            </div>
        </div>`;
}

// ── Cumulative chart ─────────────────────────────────────
function buildH2HCumulativeChart(pA, pB, rounds, colA, colB) {
    const n = rounds.length;
    // px per step for each zoom level
    const STEP = { 'fit': null, '1x': 20, '2x': 38, 'max': 60 };
    const step = STEP[h2hZoomCum];
    const W    = step ? Math.max(480, (n - 1) * step + 100) : 480;
    const H    = 240;
    const scrollable = step !== null;

    let cumA = 0, cumB = 0;
    const seriesA = rounds.map(r => { cumA += pA.rounds[r.id]?.pts ?? 0; return cumA; });
    const seriesB = rounds.map(r => { cumB += pB.rounds[r.id]?.pts ?? 0; return cumB; });

    const all  = [...seriesA, ...seriesB];
    const maxV = Math.max(...all, 1);
    const minV = Math.min(...all, 0);
    const rng  = maxV - minV || 1;

    const yTicks = 4;
    const tickVals = Array.from({length: yTicks+1}, (_, i) => Math.round(minV + (rng/yTicks)*i));
    const maxLabelLen = Math.max(...tickVals.map(v => String(v).length));
    const PAD = { t: 20, r: maxLabelLen * 7, b: 52, l: maxLabelLen * 7 + 15 };

    const chartW = W - PAD.l - PAD.r;
    const chartH = H - PAD.t - PAD.b;

    const xS = i => PAD.l + (i / Math.max(n - 1, 1)) * chartW;
    const yS = v => PAD.t + chartH - ((v - minV) / rng) * chartH;

    const pathA = seriesA.map((v, i) => `${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
    const pathB = seriesB.map((v, i) => `${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
    const dotsA = seriesA.map((v, i) => `<circle cx="${xS(i).toFixed(1)}" cy="${yS(v).toFixed(1)}" r="3" fill="${colA}"/>`).join('');
    const dotsB = seriesB.map((v, i) => `<circle cx="${xS(i).toFixed(1)}" cy="${yS(v).toFixed(1)}" r="3" fill="${colB}"/>`).join('');

    const xLabels = rounds.map((r, i) => {
        const x = xS(i);
        const cc = r.cc ?? 'un';
        return `<image href="https://flagcdn.com/w40/${cc}.png" x="${(x - 10).toFixed(1)}" y="${H - PAD.b + 20}" width="13" height="9"/>
                <text x="${x.toFixed(1) - 4}" y="${H - 10}" fill="var(--text-main)" font-size="8" text-anchor="middle">R${pad(r.n)}</text>`;
    }).join('');

    const grid = tickVals.map(v => {
        const y = yS(v);
        return `<line x1="${PAD.l}" y1="${y.toFixed(1)}" x2="${PAD.l+chartW}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>
                 <text x="${PAD.l-6}" y="${(y+4).toFixed(1)}" fill="var(--text-muted)" font-size="9" text-anchor="end">${v}</text>`;
    }).join('');

    const zoomBtns = ['fit','1x','2x','max'].map(z =>
        `<button onclick="setH2HZoom('cum','${z}')" class="h2h-zoom-btn${h2hZoomCum===z?' h2h-zoom-btn--active':''}">${z.toUpperCase()}</button>`
    ).join('');

    return `
        <div class="label mb-2 h2h-chart-header">
            <span class="h2h-chart-title"><i class="bi bi-graph-up me-2"></i>CUMULATIVE_POINTS</span>
            <div class="h2h-zoom-group">${zoomBtns}</div>
        </div>
        <div class="stats-card${scrollable ? ' chart-scroll' : ''}" style="${scrollable ? '' : 'padding:1rem 0;overflow:hidden'}">
            <svg viewBox="0 0 ${W} ${H}" class="stats-chart" style="${scrollable ? '' : 'width:100%;height:auto;display:block'}">
                ${grid}${xLabels}
                <path d="${pathA}" fill="none" stroke="${colA}" stroke-width="2"/>${dotsA}
                <path d="${pathB}" fill="none" stroke="${colB}" stroke-width="2"/>${dotsB}
            </svg>
        </div>`;
}

// ── Gap chart (A minus B per round) ─────────────────────
function buildH2HGapChart(pA, pB, rounds, colA, colB) {
    const n     = rounds.length;
    const H_PAD = 20;
    const STEP  = { 'fit': null, '1x': 20, '2x': 38, 'max': 60 };
    const step  = STEP[h2hZoomGap];
    const W     = step ? Math.max(480, n * step + H_PAD * 2) : 480;
    const H     = 200;
    const scrollable = step !== null;
    const PAD   = { t: 28, r: H_PAD, b: 52, l: H_PAD };
    const chartW = W - PAD.l - PAD.r;
    const chartH = H - PAD.t - PAD.b;

    const gaps  = rounds.map(r => (pA.rounds[r.id]?.pts ?? 0) - (pB.rounds[r.id]?.pts ?? 0));
    const maxV  = Math.max(...gaps.map(Math.abs), 1);
    const barW  = Math.min(chartW / n - 4, 40);

    const xS    = i => PAD.l + (i + 0.5) * (chartW / n);
    const yZero = PAD.t + chartH / 2;
    const yS    = v => yZero - (v / maxV) * (chartH / 2);

    const bars = gaps.map((v, i) => {
        const x   = (xS(i) - barW/2).toFixed(1);
        const y   = Math.min(yS(v), yZero).toFixed(1);
        const h   = Math.abs(yS(v) - yZero);
        const col = v > 0 ? colA : v < 0 ? colB : 'var(--border)';
        const bar = `<rect x="${x}" y="${y}" width="${barW.toFixed(1)}" height="${Math.max(h,1).toFixed(1)}" fill="${col}" opacity="0.8"/>`;
        if (v === 0) return bar;
        const labelX = xS(i).toFixed(1);
        const labelY = v > 0
            ? (parseFloat(y) - 4).toFixed(1)
            : (parseFloat(y) + Math.max(h,1) + 11).toFixed(1);
        const label = `<text x="${labelX}" y="${labelY}" fill="${col}" font-size="8" font-weight="700" text-anchor="middle">+${Math.abs(v)}</text>`;
        return bar + label;
    }).join('');

    const zeroLine = `<line x1="${PAD.l}" y1="${yZero}" x2="${PAD.l+chartW}" y2="${yZero}" stroke="var(--border)" stroke-width="1" stroke-dasharray="4,3"/>`;

    const xLabels = rounds.map((r, i) => {
        const x = xS(i);
        const cc = r.cc ?? 'un';
        return `<image href="https://flagcdn.com/w40/${cc}.png" x="${(x - 6).toFixed(1)}" y="${H - PAD.b + 20}" width="13" height="9"/>
                <text x="${x.toFixed(1)}" y="${H - 10}" fill="var(--text-main)" font-size="8" text-anchor="middle">R${pad(r.n)}</text>`;
    }).join('');

    const zoomBtns = ['fit','1x','2x','max'].map(z =>
        `<button onclick="setH2HZoom('gap','${z}')" class="h2h-zoom-btn${h2hZoomGap===z?' h2h-zoom-btn--active':''}">${z.toUpperCase()}</button>`
    ).join('');

    return `
        <div class="label mb-2 h2h-chart-header">
            <span class="h2h-chart-title"><i class="bi bi-arrows-collapse me-2"></i>POINTS_GAP_PER_ROUND<br><span class="muted h2h-chart-sub ms-3">(+ ${pA.code} / − ${pB.code})</span></span>
            <div class="h2h-zoom-group">${zoomBtns}</div>
        </div>
        <div class="stats-card${scrollable ? ' chart-scroll' : ''}" style="${scrollable ? '' : 'padding:1rem 0;overflow:hidden'}">
            <svg viewBox="0 0 ${W} ${H}" class="stats-chart" style="${scrollable ? '' : 'width:100%;height:auto;display:block'}">
                ${zeroLine}${bars}${xLabels}
            </svg>
        </div>`;
}

// ── Standing position per round (rank across ALL players) ──
function computeRoundRanks(rounds) {
    const allPlayers = h2hPlayers();
    const cum = {};
    allPlayers.forEach(p => { cum[p.code] = 0; });
    const ranksByCode = {};
    allPlayers.forEach(p => { ranksByCode[p.code] = []; });

    rounds.forEach(r => {
        allPlayers.forEach(p => { cum[p.code] += p.rounds[r.id]?.pts ?? 0; });
        const sorted = [...allPlayers].sort((a, b) => cum[b.code] - cum[a.code]);
        sorted.forEach((p, i) => { ranksByCode[p.code].push({ r, rank: i + 1 }); });
    });

    return ranksByCode;
}

function buildH2HPositionChart(pA, pB, rounds, colA, colB) {
    if (!rounds.length) return '';
    const totalPlayers = h2hPlayers().length;
    const ranks   = h2hPosMode === 'round' ? computeRoundOnlyRanks(rounds) : computeRoundRanks(rounds);
    const seriesA = ranks[pA.code].map(x => x.rank);
    const seriesB = ranks[pB.code].map(x => x.rank);

    const n = rounds.length;
    const W = 480, H = 240;

    const minV = 1, maxV = Math.max(totalPlayers, 2);
    const rng  = maxV - minV || 1;
    const maxLabelLen = String(maxV).length + 1; // "P" + digits
    const PAD  = { t: 20, r: maxLabelLen * 7, b: 52, l: maxLabelLen * 7 + 15 };
    const chartW = W - PAD.l - PAD.r;
    const chartH = H - PAD.t - PAD.b;

    const xS = i => PAD.l + (i / Math.max(n - 1, 1)) * chartW;
    // inverted axis: position 1 (best) sits at the top
    const yS = v => PAD.t + ((v - minV) / rng) * chartH;

    const pathA = seriesA.map((v, i) => `${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
    const pathB = seriesB.map((v, i) => `${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
    const dotsA = seriesA.map((v, i) => `<circle cx="${xS(i).toFixed(1)}" cy="${yS(v).toFixed(1)}" r="3" fill="${colA}"/>`).join('');
    const dotsB = seriesB.map((v, i) => `<circle cx="${xS(i).toFixed(1)}" cy="${yS(v).toFixed(1)}" r="3" fill="${colB}"/>`).join('');

    const xLabels = rounds.map((r, i) => {
        const x = xS(i);
        const cc = r.cc ?? 'un';
        return `<image href="https://flagcdn.com/w40/${cc}.png" x="${(x - 6.5).toFixed(1)}" y="${H - PAD.b + 20}" width="13" height="9"/>
                <text x="${x.toFixed(1)}" y="${H - 10}" fill="var(--text-main)" font-size="8" text-anchor="middle">R${pad(r.n)}</text>`;
    }).join('');

    // integer position ticks, capped so labels don't overlap on large leagues
    const tickStep = totalPlayers > 8 ? Math.ceil(totalPlayers / 8) : 1;
    const tickVals = [];
    for (let v = 1; v <= totalPlayers; v += tickStep) tickVals.push(v);
    if (tickVals[tickVals.length - 1] !== totalPlayers) tickVals.push(totalPlayers);

    const grid = tickVals.map(v => {
        const y = yS(v);
        return `<line x1="${PAD.l}" y1="${y.toFixed(1)}" x2="${PAD.l+chartW}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>
                 <text x="${PAD.l-6}" y="${(y+3).toFixed(1)}" fill="var(--text-muted)" font-size="9" text-anchor="end">P${v}</text>`;
    }).join('');

    const modeBtns = ['general','round'].map(m =>
        `<button onclick="setH2HPosMode('${m}')" class="h2h-zoom-btn${h2hPosMode===m?' h2h-zoom-btn--active':''}">${m.toUpperCase()}</button>`
    ).join('');

    const avg = arr => arr.reduce((s, v) => s + v, 0) / arr.length;
    const avgA = avg(seriesA), avgB = avg(seriesB);
    const bestA = Math.min(...seriesA), worstA = Math.max(...seriesA);
    const bestB = Math.min(...seriesB), worstB = Math.max(...seriesB);
    const winsA = seriesA.filter(v => v === 1).length;
    const winsB = seriesB.filter(v => v === 1).length;
    const lastLabel = h2hPosMode === 'round' ? 'R_WINS' : 'TIME_LEAD';
    const cols  = 'grid-template-columns:44px repeat(4,minmax(0,1fr));column-gap:4px;';

    const miniTable = `
        <div class="stats-card p-0 mt-2">
            <div class="h2h-round-row h2h-round-hd" style="${cols}">
                <div>PLAYER</div><div class="text-right">AVG_POS</div><div class="text-right">BEST</div><div class="text-right">WORST</div><div class="text-right">${lastLabel}</div>
            </div>
            <div class="h2h-round-row" style="${cols}">
                <div class="fw-bold" style="color:${colA}">${pA.code}</div>
                <div class="text-right fw-bold" style="color:${avgA <= avgB ? colA : 'var(--text-muted)'}">${avgA.toFixed(2)}</div>
                <div class="text-right">P${bestA}</div>
                <div class="text-right">P${worstA}</div>
                <div class="text-right${winsA >= winsB ? ' fw-bold' : ''}" style="color:${winsA >= winsB ? colA : 'var(--text-muted)'}">${winsA}</div>
            </div>
            <div class="h2h-round-row" style="${cols}">
                <div class="fw-bold" style="color:${colB}">${pB.code}</div>
                <div class="text-right fw-bold" style="color:${avgB <= avgA ? colB : 'var(--text-muted)'}">${avgB.toFixed(2)}</div>
                <div class="text-right">P${bestB}</div>
                <div class="text-right">P${worstB}</div>
                <div class="text-right${winsB >= winsA ? ' fw-bold' : ''}" style="color:${winsB >= winsA ? colB : 'var(--text-muted)'}">${winsB}</div>
            </div>
        </div>`;

    const title = h2hPosMode === 'round' ? 'ROUND_POSITION' : 'CHAMPIONSHIP_POSITION';

    return `
        <div class="label mb-2 h2h-chart-header">
            <span class="h2h-chart-title"><i class="bi bi-bar-chart-steps me-2"></i>${title}</span>
            <div class="h2h-zoom-group">${modeBtns}</div>
        </div>
        <div class="stats-card" style="padding:1rem 0;overflow:hidden">
            <svg viewBox="0 0 ${W} ${H}" class="stats-chart" style="width:100%;height:auto;display:block">
                ${grid}${xLabels}
                <path d="${pathA}" fill="none" stroke="${colA}" stroke-width="2"/>${dotsA}
                <path d="${pathB}" fill="none" stroke="${colB}" stroke-width="2"/>${dotsB}
            </svg>
        </div>
        ${miniTable}`;
}

// ── Round-only position (rank within that single round's results) ──
function computeRoundOnlyRanks(rounds) {
    const allPlayers = h2hPlayers();
    const ranksByCode = {};
    allPlayers.forEach(p => { ranksByCode[p.code] = []; });

    rounds.forEach(r => {
        const sorted = [...allPlayers].sort((a, b) => (b.rounds[r.id]?.pts ?? -Infinity) - (a.rounds[r.id]?.pts ?? -Infinity));
        sorted.forEach((p, i) => { ranksByCode[p.code].push({ r, rank: i + 1 }); });
    });

    return ranksByCode;
}



// ── Round-by-round table ─────────────────────────────────
function buildH2HRoundTable(pA, pB, rounds, colA, colB) {
    let cumA = 0, cumB = 0;
    const rows = rounds.map(r => {
        const ptA = pA.rounds[r.id]?.pts ?? null;
        const ptB = pB.rounds[r.id]?.pts ?? null;
        if (ptA !== null) cumA += ptA;
        if (ptB !== null) cumB += ptB;
        const winner = ptA !== null && ptB !== null ? (ptA > ptB ? 'A' : ptB > ptA ? 'B' : 'draw') : null;
        const roundGap = winner === 'draw' ? `<span class="muted">0</span>`
            : winner === 'A' ? `<span style="color:${colA}">+${ptA - ptB}</span>`
            : winner === 'B' ? `<span style="color:${colB}">+${ptB - ptA}</span>` : '<span class="muted">—</span>';
        const cumGap = cumA === cumB ? `<span class="muted">=</span>`
            : cumA > cumB ? `<span style="color:${colA}">+${cumA - cumB}</span>`
            : `<span style="color:${colB}">+${cumB - cumA}</span>`;
        const cc = r.cc ?? 'un';
        const bgClass = winner === 'A' ? 'h2h-row-win-a' : winner === 'B' ? 'h2h-row-win-b' : winner === 'draw' ? 'h2h-row-draw' : '';
        const ptAHtml = ptA !== null
            ? `<span class="${winner === 'A' ? 'fw-bold' : ''}" style="color:${winner === 'A' ? colA : 'var(--text-muted)'}">${ptA}</span>`
            : `<span class="muted">—</span>`;
        const ptBHtml = ptB !== null
            ? `<span class="${winner === 'B' ? 'fw-bold' : ''}" style="color:${winner === 'B' ? colB : 'var(--text-muted)'}">${ptB}</span>`
            : `<span class="muted">—</span>`;
        return `<div class="h2h-round-row ${bgClass}">
            <div class="h2h-rr-round">
                <span>R${pad(r.n)}</span>
                <img src="https://flagcdn.com/w40/${cc}.png" style="height:1em;width:1.4em;object-fit:cover;margin:0 4px 0 0;vertical-align:-0.1em;border:1px solid var(--border);flex-shrink:0">
            </div>
            <div class="h2h-rr-pts">${ptAHtml}</div>
            <div class="h2h-rr-pts">${ptBHtml}</div>
            <div class="h2h-rr-cum">
                <span style="color:${cumA >= cumB ? colA : 'var(--text-muted)'}">${cumA}</span>
                <span class="muted">–</span>
                <span style="color:${cumB >= cumA ? colB : 'var(--text-muted)'}">${cumB}</span>
            </div>
            <div class="h2h-rr-cum-gap">${cumGap}</div>
        </div>`;
    }).join('');

    return `
        <div class="label mb-2"><i class="bi bi-list-ol me-2"></i>ROUND_BY_ROUND</div>
        <div class="stats-card p-0">
            <div class="h2h-round-row h2h-round-hd">
                <div class="h2h-rr-round">ROUND</div>
                <div class="h2h-rr-pts" style="color:${colA}">${pA.code}</div>
                <div class="h2h-rr-pts" style="color:${colB}">${pB.code}</div>
                <div class="h2h-rr-cum">TOTAL</div>
                <div class="h2h-rr-cum-gap"></div>
            </div>
            ${rows}
        </div>`;
}
