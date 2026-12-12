// ── SHARED STATE ─────────────────────────────────────────
let REG          = null;
let RESULTS      = {};
let HISTORY      = null;
let HISTORY_POINTS = {};
let STATE        = {};
let activeKey    = null;
let selectedRound = null;
let cdInterval   = null;
let currentRound = null;
let nextRound    = null;

function league() { return STATE[activeKey]; }

function driverConstructorAtRound(code, roundId, drivers, rounds, transfers = []) {
    const driver = drivers?.[code];
    if (!driver) return null;
    const selectedIndex = rounds?.findIndex(round => round.id === roundId) ?? -1;
    if (selectedIndex < 0) return driver.constructor ?? null;
    let constructor = driver.constructor ?? null;
    const roundGroups = groupTransfersByRound(transfers, rounds);
    const firstEntry = roundGroups.find(group =>
        group.events.some(transfer => transfer.in === code) &&
        !roundGroups.some(previous => previous.index <= group.index &&
            previous.events.some(transfer => transfer.out === code))
    );
    if (firstEntry && selectedIndex < firstEntry.index) constructor = null;
    for (const group of roundGroups) {
        if (group.index > selectedIndex) break;
        const incoming = group.events.find(transfer => transfer.in === code);
        if (incoming) constructor = incoming.constructor ?? null;
        else if (group.events.some(transfer => transfer.out === code)) constructor = null;
    }
    return constructor;
}

function driverConstructorBeforeRound(code, roundId, drivers, rounds, transfers = []) {
    const roundIndex = rounds?.findIndex(round => round.id === roundId) ?? -1;
    if (roundIndex <= 0) return drivers?.[code]?.constructor ?? null;
    return driverConstructorAtRound(code, rounds[roundIndex - 1].id, drivers, rounds, transfers);
}

function groupTransfersByRound(transfers, rounds) {
    const groups = new Map();
    (transfers ?? []).forEach(transfer => {
        const index = rounds?.findIndex(round => round.id === transfer?.round) ?? -1;
        if (index < 0 || !transfer || (!transfer.out && !transfer.in)) return;
        if (!groups.has(index)) groups.set(index, []);
        groups.get(index).push(transfer);
    });
    return [...groups.entries()]
        .sort(([a], [b]) => a - b)
        .map(([index, events]) => ({ index, events }));
}

function transferPriceAtRound(code, roundId, rounds, transfers = []) {
    const roundIndex = rounds?.findIndex(round => round.id === roundId) ?? -1;
    if (roundIndex < 0) return null;
    let price = null;
    for (const transfer of transfers ?? []) {
        if (transfer?.in !== code) continue;
        const eventIndex = rounds.findIndex(round => round.id === transfer.round);
        if (eventIndex === roundIndex && Number.isFinite(transfer.price)) price = transfer.price;
        if (eventIndex === roundIndex + 1 && Number.isFinite(transfer.previous_price)) price = transfer.previous_price;
    }
    return price;
}

function priceAtRound(code, type, roundId, rounds, results) {
    const roundIndex = rounds?.findIndex(round => round.id === roundId) ?? -1;
    if (roundIndex < 0) return null;
    let price = null;
    for (let index = 0; index <= roundIndex; index++) {
        const value = results?.[rounds[index].id]?.[type]?.[code]?.price;
        if (value != null && Number.isFinite(Number(value))) price = Number(value);
    }
    return price;
}

function transferEntryPrice(code, transfers, rounds, results) {
    const transfer = (transfers ?? []).find(event => event?.in === code);
    if (!transfer) return null;
    return priceAtRound(code, 'drivers', transfer.round, rounds, results);
}

function applyFantasyTransferGroup(team, events) {
    const replace = code => {
        if (!code) return code;
        const transfer = events.find(event => event.out && event.out === code);
        return transfer ? (transfer.in ?? null) : code;
    };
    return {
        captain: replace(team.captain),
        drivers: team.drivers.map(replace).filter(Boolean),
        constructors: [...team.constructors],
    };
}

function fantasyTransfersForTeam(startTeam, transfers, rounds) {
    let roster = new Set([startTeam.captain, ...startTeam.drivers].filter(Boolean));
    const applicable = [];
    for (const group of groupTransfersByRound(transfers, rounds)) {
        const events = group.events.filter(event => event.out && roster.has(event.out));
        if (!events.length) continue;
        applicable.push(...events);
        for (const event of events) roster.delete(event.out);
        for (const event of events) if (event.in) roster.add(event.in);
    }
    return applicable;
}

function activeSwapTransferEvents(playerTransfers, transfers) {
    const moves = (playerTransfers ?? []).filter(move => move?.round && move.out && move.in);
    const moveKeys = new Set(moves.map(move => `${move.round}:${move.out}:${move.in}`));
    const processedEvents = new Set();
    const eventsToShow = [];
    for (const move of moves) {
        if (!move?.round || !move.out || !move.in) continue;
        const moveKey = `${move.round}:${move.out}:${move.in}`;
        if (processedEvents.has(moveKey)) continue;
        const roundEvents = (transfers ?? []).filter(event => event?.round === move.round);
        const selected = roundEvents.find(event => event.out === move.out && event.in === move.in);
        const counterpart = selected && roundEvents.find(other =>
            other !== selected && other.out === selected.in && other.in === selected.out &&
            moveKeys.has(`${other.round}:${other.out}:${other.in}`)
        );
        if (!selected || !counterpart) {
            processedEvents.add(moveKey);
            eventsToShow.push(move);
            continue;
        }
        const pair = roundEvents.filter(event =>
            event === selected || event === counterpart
        );
        pair.forEach(event => processedEvents.add(`${event.round}:${event.out}:${event.in}`));
        eventsToShow.push(...pair);
    }
    return eventsToShow.length ? eventsToShow : null;
}

function renderTransferRowsHtml(playerTransfers, transfers, rounds, drivers) {
    const moves = (playerTransfers ?? []).filter(event => event?.out || event?.in);
    if (!moves.length) return '';
    const escape = value => String(value ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    const roundTag = roundId => {
        const round = rounds?.find(item => item.id === roundId);
        const name = (round?.name ?? round?.id ?? '').toUpperCase();
        return round
            ? `<span class="d-inline-flex align-items-center gap-1"><img src="https://flagcdn.com/w40/${escape(round.cc ?? 'un')}.png" class="flag-inline" style="height:1em;width:1.4em;object-fit:cover;margin:0 4px 0 0;vertical-align:-0.1em;flex-shrink:0">${escape(name)}</span>`
            : '';
    };
    const tag = (code, constructor) => {
        const color = constructor && /^[a-z\d-]+$/i.test(constructor)
            ? `var(--${constructor.toLowerCase()})`
            : 'var(--border)';
        return `<div class="driver-tag" style="border-color:${color}">${escape(code)}</div>`;
    };
    const displayEvents = activeSwapTransferEvents(moves, transfers) ?? moves;
    const rows = displayEvents.map(event => {
            const outConstructor = drivers?.[event.out]
                ? (event.constructor ?? driverConstructorBeforeRound(event.out, event.round, drivers, rounds, transfers))
                : event.out;
            const inConstructor = drivers?.[event.in]
                ? (event.constructor ?? driverConstructorAtRound(event.in, event.round, drivers, rounds, transfers))
                : event.in;
            return `<div class="hub-row price-row transfer-row">
                <div class="d-flex align-items-center">${roundTag(event.round)}</div>
                <div class="d-flex align-items-center justify-content-end">${event.out ? tag(event.out, outConstructor) : ''}</div>
                <div class="d-flex align-items-center justify-content-end">${event.in ? tag(event.in, inConstructor) : ''}</div>
            </div>`;
        }).join('');
    return `<div class="hub-row price-row hub-row-hd detail-section-sep transfer-row"><div>TRANSFERS</div><div class="text-end"><i class="bi bi-arrow-down-short neg"></i><span class="neg diff-small">OUT</span></div><div class="text-end"><i class="bi bi-arrow-up-short pos"></i><span class="pos diff-small">IN</span></div></div>${rows}`;
}

function fantasyTeamAtRound(startTeam, transfers, roundId, rounds) {
    const selectedIndex = rounds?.findIndex(round => round.id === roundId) ?? -1;
    let team = {
        captain: startTeam.captain,
        drivers: [...startTeam.drivers],
        constructors: [...startTeam.constructors],
    };
    if (selectedIndex < 0) return team;
    for (const group of groupTransfersByRound(transfers, rounds)) {
        if (group.index > selectedIndex) break;
        team = applyFantasyTransferGroup(team, group.events);
    }
    return team;
}

// ── SESSION CONSTANTS ─────────────────────────────────────
const SESSION_DURATION = {
    fp1:  60 * 60 * 1000,
    fp2:  60 * 60 * 1000,
    fp3:  60 * 60 * 1000,
    sq:   45 * 60 * 1000,
    sr:   75 * 60 * 1000,
    q:    60 * 60 * 1000,
    r:   120 * 60 * 1000,
};
const SESSION_ORDER_STD = ['fp1', 'fp2', 'fp3', 'q', 'r'];
const SESSION_ORDER_SPR = ['fp1', 'sq', 'sr', 'q', 'r'];
const SESSION_LABELS = {
    fp1: 'FP1', fp2: 'FP2', fp3: 'FP3',
    sq: 'SPRINT_QUALIFY', sr: 'SPRINT_RACE',
    q: 'QUALIFY', r: 'RACE',
};

function sessionOrder(fmt) {
    return fmt === 'spr' ? SESSION_ORDER_SPR : SESSION_ORDER_STD;
}

// ── ROUND STATUS ──────────────────────────────────────────
function isRoundComplete(r) {
    const rd = RESULTS[r.id];
    return rd && rd.updated_to === 'r';
}

// Sessions that are "pre-race": data loaded up to these does NOT make
// a round partial. Partial = race has physically happened but points
// are not yet final (e.g. status is 'provisional').
const PRE_RACE_SESSIONS = new Set(['fp1', 'fp2', 'fp3', 'sq', 'sr', 'q']);

function isRoundPartial(r) {
    const rd = RESULTS[r.id];
    if (!rd || !rd.updated_to || rd.updated_to === 'r') return false;
    // If the most recent session scored is still pre-race, this round
    // is NOT partial — the race simply hasn't happened yet.
    if (PRE_RACE_SESSIONS.has(rd.updated_to)) return false;
    // Any other value of updated_to (besides 'r') = race done but
    // points provisional → partial.
    return true;
}

function getRoundStatus(r) {
    if (r.status === 'cancelled') return 'cancelled';
    if (isRoundComplete(r))      return 'completed';
    if (isRoundPartial(r))       return 'current';
    if (currentRound && r.id === currentRound.id) return 'current';
    if (nextRound && r.id === nextRound.id) return 'next';
    return 'upcoming';
}

function deriveCurrentRound() {
    for (const r of REG.rounds) {
        if (isRoundPartial(r)) return r;
    }
    const completedIds = new Set(REG.rounds.filter(r => isRoundComplete(r)).map(r => r.id));
    let lastIdx = -1;
    REG.rounds.forEach((r, i) => { if (completedIds.has(r.id)) lastIdx = i; });
    for (let i = lastIdx + 1; i < REG.rounds.length; i++) {
        if (REG.rounds[i].status !== 'cancelled') return REG.rounds[i];
    }
    if (lastIdx >= 0) return REG.rounds[lastIdx];
    return REG.rounds.find(r => r.status !== 'cancelled') ?? null;
}

function deriveNextRound(current = currentRound) {
    if (!current) return null;
    const idx = REG.rounds.findIndex(r => r.id === current.id);
    for (let i = idx + 1; i < REG.rounds.length; i++) {
        if (REG.rounds[i].status !== 'cancelled') return REG.rounds[i];
    }
    return null;
}

function lastCompletedRound() {
    let last = null;
    for (const r of REG.rounds) { if (isRoundComplete(r)) last = r; }
    return last;
}

function nextSession(round) {
    if (!round.sessions) return null;
    const order = sessionOrder(round.fmt);
    const now   = Date.now();
    let liveSession = null;
    for (const key of order) {
        const iso = round.sessions[key]; if (!iso) continue;
        const start = new Date(iso).getTime();
        const dur   = SESSION_DURATION[key] ?? 120 * 60 * 1000;
        if (start > now) {
            return { key, label: SESSION_LABELS[key] ?? key.toUpperCase(), iso, ms: start - now, live: false };
        }
        if (now < start + dur) {
            liveSession = { key, label: SESSION_LABELS[key] ?? key.toUpperCase(), iso, ms: 0, live: true };
        }
    }
    return liveSession;
}

// ── PURE HELPERS ──────────────────────────────────────────
function pad(n) { return String(n).padStart(2, '0'); }

function formatCD(ms) {
    if (ms <= 0) return { d: '00', h: '00', m: '00', s: '00' };
    const t = Math.floor(ms / 1000);
    return {
        d: pad(Math.floor(t / 86400)),
        h: pad(Math.floor((t % 86400) / 3600)),
        m: pad(Math.floor((t % 3600) / 60)),
        s: pad(t % 60),
    };
}

function accClass(v)  { return v >= 80 ? 'pos' : v >= 60 ? 'warn' : 'neg'; }
function ptsClass(v)  { return v < 0 ? 'neg' : ''; }

function diffHtml(diff, small) {
    const cls = small ? 'diff-small' : '';
    if (diff === 0) return `<span class="muted ${cls}">=</span>`;
    return diff > 0
        ? `<span class="pos ${cls}">+${diff.toFixed(1)}</span>`
        : `<span class="neg ${cls}">${diff.toFixed(1)}</span>`;
}

function shortName(fullName) {
    if (!fullName) return '';
    const parts = fullName.trim().split(' ');
    return parts.length < 2 ? fullName : parts[0][0] + '. ' + parts.slice(1).join(' ');
}

function sessionDateLabel(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }).toUpperCase()
        + ', '
        + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function flagImg(cc, name, cls = '') {
    return `<img src="https://flagcdn.com/w40/${cc ?? 'un'}.png" alt="${name}"${cls ? ` class="${cls}"` : ''}>`;
}

function sprintBadge(fmt, size = '') {
    if (fmt !== 'spr') return '';
    return `<span class="sprint-badge${size ? ' sprint-badge--' + size : ''}">SPRINT</span>`;
}

function roundLabel(round, statusOverride) {
    const status = statusOverride ?? getRoundStatus(round);
    const colorClass = status === 'completed' ? 'pos' : status === 'current' ? 'accent' : status === 'cancelled' ? 'neg' : status === 'next' ? 'text-main' : '';
    const labelMap   = { completed: 'COMPLETED', current: 'CURRENT', cancelled: 'CANCELLED', upcoming: 'UPCOMING', next: 'NEXT' };
    const text       = labelMap[status] ?? status.toUpperCase();
    return `R${pad(round.n)} — <span class="${colorClass}">${text}</span>`;
}
