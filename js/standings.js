// ── STANDINGS ─────────────────────────────────────────────
// Depends on: common.js, data.js

function sortDriverCodesByPrice(codes, getPrice) {
    return [...codes].sort((a, b) => {
        const priceA = Number(getPrice(a));
        const priceB = Number(getPrice(b));
        return (Number.isFinite(priceB) ? priceB : 0) -
            (Number.isFinite(priceA) ? priceA : 0) ||
            codes.indexOf(a) - codes.indexOf(b);
    });
}

function renderTeamNameSection(name) {
    const value = String(name ?? '').trim();
    if (!value) return '';
    const safeValue = value
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    return `<div class="standings-team-name">
        <div class="label">NAME_TEAM</div>
        <button type="button" class="standings-team-name-button" aria-expanded="false" onclick="toggleTeamNameTooltip(this)">
            <span class="standings-team-name-text">${safeValue}</span>
            <span class="standings-team-name-tooltip" role="tooltip">${safeValue}</span>
        </button>
    </div>`;
}

function toggleTeamNameTooltip(button) {
    const wasOpen = button.classList.contains('open');
    document.querySelectorAll('.standings-team-name-button.open').forEach(item => {
        item.classList.remove('open');
        item.setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
        button.classList.add('open');
        button.setAttribute('aria-expanded', 'true');
    }
}

function renderStandings(context = null, targetId = 'standings-wrap') {
    if (context) {
        const wrap = document.getElementById(targetId);
        if (!wrap) return;
        const players = context.players ?? [];
        const leaderPoints = players[0]?.points ?? 0;
        const escapeHtml = value => String(value ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        const rows = players.map((p, i) => {
            const isLeader = p.rank === 1;
            const detailId = context.detailIds?.[p.code];
            const pointsGap = p.points - leaderPoints;
            const gapHtml = isLeader
                ? '<span class="pos gap-leader">LEADER</span>'
                : `<span class="neg">${pointsGap}</span>`;
            const detailHtml = p.detailHtml ?? '';
            return `<div class="standings-row${isLeader ? ' standings-row--leader' : ''}">
                <div class="standings-main${detailId ? ' history-standing-main--expand' : ''}"
                    data-player-code="${escapeHtml(p.code)}"
                    ${detailId ? `role="button" tabindex="0" aria-expanded="false" aria-controls="${escapeHtml(detailId)}" aria-label="Show roster details for ${escapeHtml(p.code)}"` : ''}>
                    <div class="s-rank-wrap"><div class="s-rank">${escapeHtml(p.rank)}</div></div>
                    <div class="s-name"><div class="s-name-inner"><div class="s-code">${escapeHtml(p.code)}</div>${p.name ? `<div class="s-player-name">${escapeHtml(p.name)}</div>` : ''}</div></div>
                    <div class="s-pts${isLeader ? ' leader-pts' : ''}">${escapeHtml(p.points)}</div>
                    <div class="s-wins">${escapeHtml(p.wins ?? '—')}</div>
                    <div class="s-gap">${gapHtml}</div>
                    ${detailId ? '<i class="bi bi-chevron-down s-chevron ms-2"></i>' : ''}
                </div>
                ${detailHtml}
            </div>`;
        }).join('');
        wrap.innerHTML = `<div class="b">
            <div class="standings-header">
                <div class="label text-center">#</div><div class="label">PLAYER</div>
                <div class="label text-right">PTS</div><div class="label text-right">W</div>
                <div class="label text-right">GAP</div>
            </div>${rows}
        </div>`;
        return;
    }
    const players = league().players;
    const wrap    = document.getElementById(targetId);

    // ── Compute previous-round rank ───────────────────────
    const doneRounds = REG.rounds.filter(r => RESULTS[r.id]);
    const prevRound  = doneRounds.length >= 2 ? doneRounds[doneRounds.length - 2] : null;
    const prevRankMap = {};
    if (prevRound) {
        const prevIdx = REG.rounds.indexOf(prevRound);
        const prevPts = players.map(p => ({
            code: p.code,
            pts: REG.rounds
                .filter((r, ri) => ri <= prevIdx && RESULTS[r.id])
                .reduce((s, r) => s + (p.rounds[r.id]?.pts ?? 0), 0)
        })).sort((a, b) => b.pts - a.pts);
        prevPts.forEach((x, i) => { prevRankMap[x.code] = i + 1; });
    }

    let html = `
        <div class="standings-header">
            <div class="label text-center">#</div>
            <div class="label">PLAYER</div>
            <div class="label text-right">PTS</div>
            <div class="label text-right">W</div>
            <div class="label text-right">GAP</div>
        </div>`;

    players.forEach((p, i) => {
        const isLeader = i === 0;
        const gapHtml  = isLeader
            ? `<span class="pos gap-leader">LEADER</span>`
            : `<span class="neg">${p.gap}</span>`;

        // Trend icon vs previous round ranking
        const prevRank = prevRankMap[p.code];
        let trendHtml = '';
        if (prevRank != null) {
            const delta = prevRank - p.rank; // positive = moved up
            if (delta > 0)      trendHtml = `<i class="bi bi-caret-up-fill s-trend pos"></i>`;
            else if (delta < 0) trendHtml = `<i class="bi bi-caret-down-fill s-trend neg"></i>`;
            else                trendHtml = '';
        }
        const rankClass = prevRankMap[p.code] == null ? '' : (prevRankMap[p.code] - p.rank > 0 ? ' pos' : prevRankMap[p.code] - p.rank < 0 ? ' neg' : '');

        const allDrivers = [p.team.captain, ...p.team.drivers];
        const dRows      = buildRosterRows(allDrivers, 'drivers', p, selectedRound);
        const cRows      = buildRosterRows(p.team.constructors, 'constructors', p);
        const transferRows = buildTransferRows(p);

        const driverNames      = activeRoster(allDrivers, p).join('+');
        const constructorNames = activeRoster(p.team.constructors, p).join('+');
        const copyRow = `
            <div class="detail-copy-row">
                <button class="price-toggle" data-copy="${driverNames.replace(/"/g, '&quot;')}" onclick="copyTeamClipboard(this)">
                    <span class="d-flex flex-column align-items-center lh-sm"><span><i class="bi bi-clipboard me-1"></i>COPY</span><span>DRIVERS</span></span>
                </button>
                <button class="price-toggle" data-copy="${constructorNames.replace(/"/g, '&quot;')}" onclick="copyTeamClipboard(this)">
                    <span class="d-flex flex-column align-items-center lh-sm"><span><i class="bi bi-clipboard me-1"></i>COPY</span><span>CONSTRUCTORS</span></span>
                </button>
            </div>`;

        const budgetDiff  = p.budgetCurr - p.budgetInit;
        const totalBlock  = `
            <div class="detail-total">
                <div class="detail-total-col detail-total-label">TOTAL</div>
                <div class="detail-total-col">
                    <div class="detail-total-val">${p.budgetInit.toFixed(1)}M</div>
                </div>
                <div class="detail-total-col">
                    <div class="detail-total-val detail-total-curr">
                        ${diffHtml(budgetDiff, true)}
                        <span>${p.budgetCurr.toFixed(1)}M</span>
                    </div>
                </div>
            </div>`;

        html += `
            <div class="standings-row${isLeader ? ' standings-row--leader' : ''}">
                <div class="standings-main" onclick="toggleDetail('sd-${p.code}',this)">
                    <div class="s-rank-wrap">${trendHtml}<div class="s-rank${rankClass}">${p.rank}</div></div>
                    <div class="s-name">
                        <div class="s-name-inner">
                            <div class="s-code">${p.code}</div>
                            <div class="s-player-name">${p.name}</div>
                        </div>
                    </div>
                    <div class="s-pts${isLeader ? ' leader-pts' : ''}">${p.totalPts}</div>
                    <div class="s-wins">${p.wins}</div>
                    <div class="s-gap">${gapHtml}</div>
                    <i class="bi bi-chevron-down s-chevron ms-2"></i>
                </div>
                <div class="standings-detail" id="sd-${p.code}">
                    ${renderTeamNameSection(p.name)}
                    <div class="hub-row price-row hub-row-hd">
                        <div>DRIVER</div><div>INIT</div><div>CURR</div>
                    </div>
                    ${dRows}
                    <div class="hub-row price-row hub-row-hd detail-section-sep">
                        <div>CONSTRUCTOR</div><div>INIT</div><div>CURR</div>
                    </div>
                    ${cRows}
                    ${totalBlock}
                    ${transferRows}
                    ${copyRow}
                </div>
            </div>`;
    });

    wrap.innerHTML = html;
}

function buildTransferRows(p) {
    const moves = fantasyTransfersForTeam(p.startTeam ?? p.team, REG.transfers, REG.rounds)
        .filter(t => t.out || t.in);
    return renderTransferRowsHtml(moves, REG.transfers, REG.rounds, REG.drivers);
}

// p.team already includes every applicable global transfer.
function activeRoster(codes, p) {
    return codes;
}

// Price rows for a list of drivers/constructors. A transferred-out code gets a
// red OUT arrow; its replacement is listed right below it with a green IN arrow.
// Works whether `codes` is the original team (…OCO…) or already the post-transfer
// one (…CAM…): in both cases the OUT driver is shown followed by its replacement.
function buildRosterRows(codes, type, p, roundId = selectedRound) {
    const transfers = fantasyTransfersForTeam(p.startTeam ?? p.team, REG.transfers, REG.rounds)
        .filter(t => t.out && t.in);
    const seen = new Set();
    let html = '';

    // follow "in ← out" links back to the original driver of that slot
    const rootOf = code => {
        const guard = new Set();
        let c = code;
        for (;;) {
            const t = transfers.find(t => t.in === c);
            if (!t || guard.has(c)) return c;
            guard.add(c);
            c = t.out;
        }
    };
    const emit = (code, isIn) => {
        if (seen.has(code)) return;
        seen.add(code);
        const next = transfers.filter(t => t.out === code);
        const incomingTransfer = isIn ? transfers.find(t => t.in === code) : null;
        html += buildPriceRow(code, type, code === p.team.captain, {
            isIn, isOut: next.length > 0, roundId, constructor: incomingTransfer?.constructor,
            acquisitionPrice: incomingTransfer ? transferEntryPrice(code, transfers, REG.rounds, RESULTS) : null,
        });
        next.forEach(t => emit(t.in, true));
    };
    const orderedCodes = type === 'drivers'
        ? sortDriverCodesByPrice(codes, code =>
            latestPrice(code, type) ?? REG.drivers[code]?.init_price ?? 0)
        : codes;
    orderedCodes.forEach(c => emit(rootOf(c), false));
    return html;
}

function buildPriceRow(code, type, isCap, flags = {}) {
    const reg   = type === 'drivers' ? REG.drivers[code] : REG.constructors[code];
    if (!reg) return '';
    const constructor = type === 'drivers' ? (flags.constructor ?? reg.constructor) : code;
    const border = constructor ? `var(--${constructor.toLowerCase()})` : 'var(--border)';
    const initP = flags.isIn
        ? (flags.acquisitionPrice ?? reg.init_price ?? 0)
        : (reg.init_price ?? 0);
    const currP = latestPrice(code, type) ?? initP;
    const diff  = currP - initP;
    const arrows = (flags.isIn  ? '<i class="bi bi-arrow-up-short pos ms-1"></i><span class="pos diff-small">IN</span>'    : '')
                 + (flags.isOut ? '<i class="bi bi-arrow-down-short neg ms-1"></i><span class="neg diff-small">OUT</span>' : '');
    return `
        <div class="hub-row price-row">
            <div class="driver-tag" style="border-color:${border}">
                ${code}${isCap ? '<span class="x2">X2</span>' : ''}${arrows}
            </div>
            <div>${initP.toFixed(1)}M</div>
            <div class="price-curr-cell">
                ${diffHtml(diff, true)}
                <span>${currP.toFixed(1)}M</span>
            </div>
        </div>`;
}

function copyTeamClipboard(btn) {
    const text = btn.dataset.copy;
    if (!text) return;

    const showCopied = () => {
        if (btn._copyTimeout) clearTimeout(btn._copyTimeout);
        const original = btn.innerHTML;
        btn.classList.add('price-toggle--active');
        btn.innerHTML = `<i class="bi bi-check2 me-1"></i>COPIED`;
        btn._copyTimeout = setTimeout(() => {
            btn.innerHTML = original;
            btn.classList.remove('price-toggle--active');
        }, 1500);
    };

    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(showCopied).catch(() => fallbackCopy(text, showCopied));
    } else {
        fallbackCopy(text, showCopied);
    }
}

function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); onDone(); } catch (e) { /* clipboard unavailable */ }
    document.body.removeChild(ta);
}

function toggleDetail(id, rowEl) {
    const detail  = document.getElementById(id);
    const chevron = rowEl.querySelector('.s-chevron');
    const isOpen  = detail.classList.toggle('open');
    chevron?.classList.toggle('open', isOpen);
}
