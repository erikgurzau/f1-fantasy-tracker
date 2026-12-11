let historySeasonTeamBudget = 100;
let historySeasonTeamUseInit = true;
let historyPlayerFilter = "";
let currentHistoryStatsCtx = null;
let currentHistoryStandingsCtx = null;

function refreshHistorySeasonTeam() {
  const el = document.getElementById("hist-season-team-wrap");
  if (!el || !currentHistoryStatsCtx) return;
  currentHistoryStatsCtx.budget = historySeasonTeamBudget;
  currentHistoryStatsCtx.useInit = historySeasonTeamUseInit;
  el.innerHTML = buildSeasonTeamInner(currentHistoryStatsCtx);
}

globalThis.setHistorySeasonTeamBudget = (v) => {
  historySeasonTeamBudget = Number.isFinite(v) && v > 0 ? v : 100;
  refreshHistorySeasonTeam();
};

globalThis.toggleHistorySeasonTeamPrice = () => {
  historySeasonTeamUseInit = !historySeasonTeamUseInit;
  refreshHistorySeasonTeam();
};

globalThis.toggleHistoryStatsDropdown = () => {
  document.getElementById("hist-stats-dd-player")?.classList.toggle("open");
};

globalThis.closeHistoryStatsDropdown = () => {
  document.getElementById("hist-stats-dd-player")?.classList.remove("open");
};

document.addEventListener("click", (e) => {
  if (!e.target.closest("#hist-stats-dd-player")) globalThis.closeHistoryStatsDropdown();
}, true);

globalThis.setHistoryStatsPlayerFilter = (val) => {
  historyPlayerFilter = val;
  if (!currentHistoryStatsCtx) return;
  currentHistoryStatsCtx.playerFilter = val;
  const doneRounds = currentHistoryStatsCtx.rounds.filter(
    (r) => currentHistoryStatsCtx.isRoundComplete(r) || currentHistoryStatsCtx.isRoundPartial(r)
  );
  const filterEl = document.getElementById("hist-stats-player-filter");
  if (filterEl) filterEl.outerHTML = buildPlayerFilter(currentHistoryStatsCtx);
  const dSec = document.getElementById("hist-stats-driver-section");
  const cSec = document.getElementById("hist-stats-constructor-section");
  const pSec = document.getElementById("hist-stats-player-section");
  if (dSec) dSec.outerHTML = buildDriverStats(doneRounds, currentHistoryStatsCtx);
  if (cSec) cSec.outerHTML = buildConstructorStats(doneRounds, currentHistoryStatsCtx);
  if (pSec) pSec.outerHTML = buildPlayerStats(doneRounds, currentHistoryStatsCtx);
};

globalThis.renderHistory = function renderHistory() {
  const wrap = document.getElementById("history-wrap");
  if (!wrap) return;

  const currentSeason = {
    year: REG.season,
    rounds: REG.rounds,
    transfers: REG.transfers ?? [],
    standings: league().players.map((p) => ({
      code: p.code,
      name: p.name,
      rank: p.rank,
      points: p.totalPts,
      roster: p.startTeam ?? p.team,
    })),
  };

  const model = HistoryModel.build(activeKey, HISTORY, currentSeason, HISTORY_POINTS);
  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  const centerScrollItem = (container, item, behavior = "smooth", axis = "x") => {
    if (!container || !item) return;
    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const vertical = axis === "y" || axis === "y-top" || axis === "y-bottom";
    const current = vertical ? container.scrollTop : container.scrollLeft;
    const containerSize = vertical ? container.clientHeight : container.clientWidth;
    const itemStart = vertical ? itemRect.top - containerRect.top : itemRect.left - containerRect.left;
    const itemSize = vertical ? itemRect.height : itemRect.width;
    const contentSize = vertical ? container.scrollHeight : container.scrollWidth;
    const offset = axis === "y-top" ? 0
      : axis === "y-bottom" ? (containerSize - itemSize)
      : (containerSize - itemSize) / 2;
    const target = current + itemStart - offset;
    const max = contentSize - containerSize;
    container.scrollTo(vertical
      ? { top: Math.max(0, Math.min(max, target)), behavior }
      : { left: Math.max(0, Math.min(max, target)), behavior });
  };

  const firstRecorded = (player) => `${player.firstYear}`;

  const playerSeasons = (player) => model.seasons
    .map((season) => season.standings.find((standing) => standing.code === player.code))
    .filter(Boolean);
  const playerRaceWins = (player) => {
    const seasons = playerSeasons(player);
    const knownWins = seasons.filter((standing) => Number.isFinite(standing.wins));
    if (!knownWins.length) return null;
    return knownWins.reduce((sum, standing) => sum + standing.wins, 0);
  };
  const raceWinTotals = model.allTime
    .map(playerRaceWins)
    .filter(Number.isFinite);
  const bestValues = {
    titles: Math.max(0, ...model.allTime.map((player) => player.titles)),
    averagePoints: Math.max(0, ...model.allTime.map((player) => player.averagePoints)),
    averagePosition: Math.min(...model.allTime.map((player) => player.averagePosition)),
    podiums: Math.max(0, ...model.allTime.map((player) => player.podiums)),
    raceWins: raceWinTotals.length ? Math.max(...raceWinTotals) : null,
  };

  const playerDetails = (player, index) => {
    const totalWins = playerRaceWins(player);
    const stats = [
      { label: "ENTRY_SEASON", value: firstRecorded(player), best: false },
      { label: "CHAMPIONSHIP_WINS", value: player.titles, best: player.titles === bestValues.titles },
      { label: "AVG_PTS_SEASONS", value: player.averagePoints.toFixed(2), best: player.averagePoints === bestValues.averagePoints },
      { label: "AVG_POSITION", value: player.averagePosition.toFixed(2), best: player.averagePosition === bestValues.averagePosition },
      { label: "PODIUMS", value: player.podiums, best: player.podiums === bestValues.podiums },
      {
        label: "RACE_WINS",
        value: totalWins ?? "—",
        best: totalWins != null && totalWins === bestValues.raceWins,
      },
    ];
    const cells = stats.map((stat) => `
      <div class="sc${stat.best ? " history-player-stat--best" : ""}">
        <div class="sl">${stat.label}</div>
        <div class="sv">${escapeHtml(stat.value)}${stat.unit ? ` <span class="muted diff-small">${stat.unit}</span>` : ""}</div>
      </div>`);
    const rows = [];
    for (let i = 0; i < cells.length; i += 2) {
      rows.push(`<div class="stat-sec-row">${cells.slice(i, i + 2).join("")}</div>`);
    }
    const detailId = `history-player-detail-${index}`;
    return `<div class="standings-detail history-player-detail" id="${detailId}" role="region" aria-label="Career statistics for ${escapeHtml(player.code)}" hidden>
      <div class="stat-secondary history-player-stats">${rows.join("")}</div>
    </div>`;
  };

  const allTimeRows = model.allTime.map((player, index) => {
    const detailId = `history-player-detail-${index}`;
    return `<div class="standings-row${player.gap === 0 ? " standings-row--leader" : ""}">
        <div class="standings-main history-all-time-main history-standing-main--expand"
          role="button" tabindex="0" aria-expanded="false" aria-controls="${detailId}"
          aria-label="Show career statistics for ${escapeHtml(player.code)}">
            <div class="s-rank-wrap"><div class="s-rank">${index + 1}</div></div>
            <div class="s-name"><div class="s-name-inner"><div class="s-code">${escapeHtml(player.code)}</div></div></div>
            <div class="s-pts${player.gap === 0 ? " leader-pts" : ""}">${escapeHtml(player.points)}</div>
            <div class="s-gap">${
              player.gap === 0
                ? '<span class="pos gap-leader">LEADER</span>'
                : `<span class="neg">-${escapeHtml(player.gap)}</span>`
            }</div>
            <i class="bi bi-chevron-down s-chevron ms-2"></i>
        </div>
        ${playerDetails(player, index)}
      </div>`;
  }).join("");

  const summaryCards = [];
  if (model.allTime.length) {
    const maxTitles = Math.max(...model.allTime.map((p) => p.titles));
    summaryCards.push({
      icon: "bi-trophy",
      tone: "warn",
      label: "CHAMPIONSHIP_WINS",
      value: maxTitles,
      unit: maxTitles === 1 ? "WIN" : "WINS",
      subs: [...model.allTime]
        .sort((a, b) => b.titles - a.titles || b.points - a.points)
        .map((player) => ({ ...player, extra: `${player.titles} WINS` })),
    });

  }

  if (model.pointsRecord) {
    summaryCards.push({
      icon: "bi-arrow-up-circle",
      tone: "pos",
      label: "HIGHEST_SEASON_POINTS",
      value: model.pointsRecord.points,
      unit: "PTS",
      subs: [{
        code: model.pointsRecord.code,
        extra: String(model.pointsRecord.year),
      }],
    });
  }

  if (model.longestStreak) {
    summaryCards.push({
      icon: "bi-fire",
      tone: "warn",
      label: "LONGEST_TITLE_STREAK",
      value: model.longestStreak.length,
      unit: model.longestStreak.length === 1 ? "TITLE" : "TITLES",
      subs: [{
        code: model.longestStreak.code,
        extra: `${model.longestStreak.startYear}-${model.longestStreak.endYear}`,
      }],
    });
  }

  if (model.bestWinStreak) {
    summaryCards.push({
      icon: "bi-fire",
      tone: "warn",
      label: "BEST_WIN_STREAK",
      value: model.bestWinStreak.length,
      unit: "WINS",
      subs: model.bestWinStreak.leaders.map((leader) => ({
        code: leader.code,
        extra: String(leader.year),
        roundInfo: { start: leader.startRound, end: leader.endRound },
      })),
    });
  }

  if (model.bestRound) {
    summaryCards.push({
      icon: "bi-flag",
      tone: "pos",
      label: "BEST_ROUND",
      value: model.bestRound.points,
      unit: "PTS",
      subs: model.bestRound.leaders.map((leader) => ({
        code: leader.code,
        extra: String(leader.year),
        roundInfo: { start: leader.round, end: leader.round },
      })),
    });
  }

  if (model.singleSeasonRaceWins) {
    summaryCards.push({
      icon: "bi-flag",
      tone: "pos",
      label: "MOST_RACE_WINS_IN_ONE_SEASON",
      value: model.singleSeasonRaceWins.wins,
      unit: "WINS",
      subs: model.singleSeasonRaceWins.leaders.map((leader) => ({
        code: leader.code,
        extra: String(leader.year),
      })),
    });
  }

  if (model.biggestGap) {
    summaryCards.push({
      icon: "bi-arrows-expand",
      tone: "pos",
      label: "LARGEST_1ST_2ND_GAP",
      value: model.biggestGap.points,
      unit: "PTS",
      subs: [{
        code: model.biggestGap.leader.code,
        extra: String(model.biggestGap.year),
      }],
    });
  }

  const renderSummaryRoundTooltip = (roundInfo, tooltipId) => {
    const { start, end } = roundInfo;
    const sameRound = start.id === end.id;
    const title = sameRound
      ? `ROUND_${pad(start.n)}`
      : `R${pad(start.n)} → R${pad(end.n)}`;
    const roundRows = (sameRound ? [start] : [start, end]).map((round) => `
      <span style="display:flex;align-items:center;gap:.35rem;margin-top:3px">
        <img src="https://flagcdn.com/w40/${escapeHtml(round.cc ?? "un")}.png" width="20" height="13" style="border:1px solid var(--border)">
        <span style="font-size:.78rem;color:var(--text-main)">${escapeHtml(round.name ?? "").toUpperCase()}</span>
      </span>`).join("");
    return `<span class="xpt-tooltip-wrap" onclick="toggleXptTooltip('${tooltipId}')">
      <i class="bi bi-info-circle xpt-info-icon"></i>
      <span class="xpt-tooltip" id="${tooltipId}">
        <span class="xpt-tooltip-label">${title}</span>${roundRows}
      </span>
    </span>`;
  };
  const renderSummarySubs = (card) => card.subs.map((player, index) => {
      const extra = player.extra ? escapeHtml(player.extra) : "";
      const roundInfo = player.roundInfo
        ? renderSummaryRoundTooltip(player.roundInfo, `history-record-${card.label.toLowerCase()}-${index}`)
        : "";
      return `<span class="rec-sub-row">
        <span class="rec-sub"><span class="fw-bold">${escapeHtml(player.code)}</span></span>
        ${extra ? `<span class="rec-sub-extra muted text-uppercase">${extra}</span>` : ""}${roundInfo}
      </span>`;
    }).join("");
  const renderSummaryCard = (card) => {
    return `<div class="rec-cell">
      <div class="rec-cell-top">
        <i class="bi ${escapeHtml(card.icon)} ${escapeHtml(card.tone)} rec-icon"></i>
        <span class="label rec-label">${escapeHtml(card.label)}</span>
      </div>
      <div class="rec-val">${escapeHtml(card.value)}<span class="rec-unit"> ${escapeHtml(card.unit)}</span></div>
      ${card.subs.length ? `<div class="rec-subs">${renderSummarySubs(card)}</div>` : ""}
    </div>`;
  };
  const championshipWinsCard = summaryCards.find(
    (card) => card.label === "CHAMPIONSHIP_WINS"
  );
  const championshipStandings = championshipWinsCard?.subs ?? [];
  const championshipYearsByPlayer = new Map();
  for (const season of model.seasons) {
    const champion = season.standings?.find((standing) => standing.rank === 1);
    if (!champion) continue;
    const years = championshipYearsByPlayer.get(champion.code) ?? [];
    years.push(season.year);
    championshipYearsByPlayer.set(champion.code, years);
  }
  championshipYearsByPlayer.forEach((years) => years.sort((a, b) => a - b));
  const championshipWinsHtml = championshipWinsCard
    ? `<div class="banner history-championship-wins mb-4">
        ${championshipStandings.length ? `
        <div class="history-wins-board">
          ${championshipStandings.map((player, index) => {
            const rank = index + 1;
            const titleCount = Math.max(0, Number(player.titles) || 0);
            const trophiesHtml = Array.from({ length: titleCount }, (_, i) =>
              `<i class="bi bi-trophy-fill history-wins-trophy" style="--trophy-i:${i}" aria-hidden="true"></i>`
            ).join("");
            const detailId = `history-wins-years-${index}`;
            const yearsHtml = (championshipYearsByPlayer.get(player.code) ?? [])
              .map((year) => `<span class="history-wins-year">${escapeHtml(year)}</span>`)
              .join("");
            const expandable = titleCount > 0;
            return `<div class="history-wins-item">
              <div class="history-wins-row${expandable ? " history-standing-main--expand" : ""}"${expandable ? ` role="button" tabindex="0" aria-expanded="false" aria-controls="${detailId}" aria-label="Show title years for ${escapeHtml(player.code)}"` : ""}>
                <span class="history-wins-rank">${rank}</span>
                <span class="history-wins-code">${escapeHtml(player.code)}</span>
                <span class="history-wins-trophies" aria-label="${escapeHtml(titleCount)} titles">${trophiesHtml}</span>
                <span class="history-wins-value${rank === 1 ? " history-wins-value--leader" : ""}">${escapeHtml(player.titles)}<small>TITLES</small></span>
                ${expandable ? '<i class="bi bi-chevron-down s-chevron"></i>' : ""}
              </div>
              ${expandable ? `<div class="history-wins-detail" id="${detailId}" hidden>${yearsHtml}</div>` : ""}
            </div>`;
          }).join("")}
        </div>` : ""}
      </div>`
    : "";
  const summaryHtml = summaryCards
    .filter((card) => card.label !== "CHAMPIONSHIP_WINS")
    .map(renderSummaryCard)
    .join("");
  const summaryGrid = summaryHtml
    ? `<div class="rec-grid history-records-grid b mb-4">${summaryHtml}</div>`
    : '<div class="history-record-empty muted">NO_RECORDS</div>';

  const tagColor = (catalogCode, constructorCode) => {
    const raw = constructorCode || catalogCode || "cad";
    return /^[a-zA-Z0-9-]+$/.test(raw) ? raw.toLowerCase() : "cad";
  };

  const buildHistoryStatsCtx = (seasonYear) => {
    const isActiveSeason = Number(seasonYear) === Number(REG.season) &&
      Array.isArray(REG.rounds) && REG.rounds.length > 0;
    const makeCtx = (drivers, constructors, rounds, results, players, transfers = []) => {
      const latestForSeason = (code, type) => {
        let price = null;
        for (const r of rounds) {
          if (type === "drivers") {
            const transferPrice = transferPriceAtRound(code, r.id, rounds, transfers);
            if (transferPrice != null) price = transferPrice;
          }
          const entry = results[r.id]?.[type]?.[code];
          if (entry?.price != null) price = entry.price;
        }
        return price;
      };
      return {
        drivers,
        constructors,
        rounds,
        transfers,
        results,
        players,
        playerFilter: players.some((p) => p.code === historyPlayerFilter) ? historyPlayerFilter : "",
        idPrefix: "hist-",
        filterDropdownId: "hist-stats-dd-player",
        filterToggleFn: "toggleHistoryStatsDropdown",
        filterCloseFn: "closeHistoryStatsDropdown",
        filterSetFn: "setHistoryStatsPlayerFilter",
        latestPrice: latestForSeason,
        isRoundComplete: (r) => results[r.id]?.updated_to === "r",
        isRoundPartial: (r) => {
          const upd = results[r.id]?.updated_to;
          return Boolean(upd && upd !== "r" && !PRE_RACE_SESSIONS.has(upd));
        },
        budget: historySeasonTeamBudget,
        useInit: historySeasonTeamUseInit,
        budgetFn: "setHistorySeasonTeamBudget",
        toggleFn: "toggleHistorySeasonTeamPrice",
        wrapId: "hist-season-team-wrap",
      };
    };

    if (isActiveSeason) {
      return makeCtx(REG.drivers, REG.constructors, REG.rounds, RESULTS, league().players, REG.transfers);
    }

    const yearData = HISTORY?.[String(seasonYear)];
    const results = HISTORY_POINTS?.[String(seasonYear)];
    const champ = yearData?.championships?.find((c) => c?.key === activeKey);
    if (!yearData?.drivers || !yearData?.constructors ||
        !Array.isArray(yearData?.rounds) || !results || !champ?.players?.length) {
      return null;
    }

    const roundsList = yearData.rounds;
    const seasonTransfers = yearData.transfers ?? [];
    const latestInSeason = (code, type) => {
      let price = null;
      for (const r of roundsList) {
        if (type === "drivers") {
          const transferPrice = transferPriceAtRound(code, r.id, roundsList, seasonTransfers);
          if (transferPrice != null) price = transferPrice;
        }
        const entry = results[r.id]?.[type]?.[code];
        if (entry?.price != null) price = entry.price;
      }
      return price;
    };

    const players = champ.players
      .filter((pl) => pl?.team?.captain && Array.isArray(pl.team.drivers) && Array.isArray(pl.team.constructors))
      .map((pl) => {
        const startTeam = pl.team;
        const team = fantasyTeamAtRound(startTeam, seasonTransfers, roundsList.at(-1)?.id, roundsList);
        const rounds = {};
        let totalPts = 0;
        let totalExp = 0;
        let totalExpAvailable = true;

        roundsList.forEach((r, ri) => {
          const rd = results[r.id];
          if (!rd) return;
          const active = fantasyTeamAtRound(startTeam, seasonTransfers, r.id, roundsList);
          let rPts = 0;
          let rExp = 0;
          let roundExpAvailable = true;
          const driverBreakdown = {};
          const constructorBreakdown = {};
          [active.captain, ...active.drivers].forEach((d) => {
            const isCap = d === active.captain;
            const base = rd.drivers?.[d];
            if (!base) { roundExpAvailable = false; return; }
            rPts += isCap ? base.pts * 2 : base.pts;
            if (Number.isFinite(base.exp)) rExp += isCap ? base.exp * 2 : base.exp;
            else roundExpAvailable = false;
            driverBreakdown[d] = { pts: base.pts, exp: Number.isFinite(base.exp) ? base.exp : null, isCap };
          });
          active.constructors.forEach((c) => {
            const base = rd.constructors?.[c];
            if (!base) { roundExpAvailable = false; return; }
            rPts += base.pts;
            if (Number.isFinite(base.exp)) rExp += base.exp;
            else roundExpAvailable = false;
            constructorBreakdown[c] = { pts: base.pts, exp: Number.isFinite(base.exp) ? base.exp : null };
          });
          const acc = !roundExpAvailable ? null : rExp !== 0 ? Math.max(0, 100 - Math.abs(rPts - rExp) / Math.abs(rExp) * 100) : 0;
          rounds[r.id] = { pts: rPts, exp: roundExpAvailable ? rExp : null, acc, drivers: driverBreakdown, constructors: constructorBreakdown };
          totalPts += rPts;
          if (roundExpAvailable) totalExp += rExp;
          else totalExpAvailable = false;
        });

        const allDrivers = [team.captain, ...team.drivers];
        const startDrivers = [startTeam.captain, ...startTeam.drivers];
        const budgetInit = startDrivers.reduce((s, d) => s + (yearData.drivers[d]?.init_price ?? 0), 0)
          + startTeam.constructors.reduce((s, c) => s + (yearData.constructors[c]?.init_price ?? 0), 0);
        const budgetCurr = allDrivers.reduce((s, d) => s + (latestInSeason(d, "drivers") ?? yearData.drivers[d]?.init_price ?? 0), 0)
          + team.constructors.reduce((s, c) => s + (latestInSeason(c, "constructors") ?? yearData.constructors[c]?.init_price ?? 0), 0);

        const totalAcc = !totalExpAvailable ? null : totalExp !== 0
          ? Math.max(0, 100 - Math.abs(totalPts - totalExp) / Math.abs(totalExp) * 100)
          : 0;
        return { ...pl, startTeam, team, rounds, totalPts, totalExp: totalExpAvailable ? totalExp : null, totalAcc, budgetInit, budgetCurr, wins: 0 };
      });

    if (!players.length) return null;

    roundsList.filter((r) => results[r.id]?.updated_to === "r").forEach((r) => {
      let best = -Infinity;
      let winners = [];
      players.forEach((p) => {
        const rp = p.rounds[r.id]?.pts ?? -Infinity;
        if (rp > best) { best = rp; winners = [p.code]; }
        else if (rp === best) winners.push(p.code);
      });
      winners.forEach((code) => {
        const p = players.find((x) => x.code === code);
        if (p) p.wins++;
      });
    });

    return makeCtx(yearData.drivers, yearData.constructors, roundsList, results, players, seasonTransfers);
  };

  const renderSeasonSection = (season) => {
    const ranked = [...(season.standings ?? [])].sort((a, b) =>
      (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
    );
    const drivers = season.drivers ?? null;
    const constructors = season.constructors ?? null;
    const seasonRounds = season.rounds ?? (Number(season.year) === Number(REG.season)
      ? REG.rounds
      : HISTORY?.[String(season.year)]?.rounds ?? []);
    const seasonResults = Number(season.year) === Number(REG.season)
      ? RESULTS
      : HISTORY_POINTS?.[String(season.year)] ?? {};
    const renderRosterRows = (codes, type, roster, playerTransfers) => {
      const catalog = type === "drivers" ? drivers : constructors;
      const transfers = (playerTransfers ?? [])
        .filter((transfer) => transfer?.out && transfer?.in);
      const seen = new Set();
      let html = "";

      const rootOf = (code) => {
        const visited = new Set();
        let current = code;
        while (true) {
          const transfer = transfers.find((item) => item.in === current);
          if (!transfer || visited.has(current)) return current;
          visited.add(current);
          current = transfer.out;
        }
      };

      const emit = (code, isIn = false) => {
        if (seen.has(code)) return;
        seen.add(code);
        const nextTransfers = transfers.filter((item) => item.out === code);
        const item = catalog[code];
        const incomingTransfer = isIn ? transfers.find((transfer) => transfer.in === code) : null;
        const initPrice = incomingTransfer
          ? (transferEntryPrice(code, transfers, seasonRounds, seasonResults) ?? Number(item.init_price))
          : Number(item.init_price);
        const currentPrice = season.prices?.[type]?.[code];
        const currentPriceHtml = Number.isFinite(currentPrice)
          ? `${diffHtml(currentPrice - initPrice, true)}<span>${currentPrice.toFixed(1)}M</span>`
          : "—";
        const color = type === "drivers"
          ? tagColor(code, incomingTransfer?.constructor ?? item.constructor)
          : tagColor(code, code);
        const arrows = (isIn
          ? '<i class="bi bi-arrow-up-short pos ms-1"></i><span class="pos diff-small">IN</span>'
          : "") + (nextTransfers.length
          ? '<i class="bi bi-arrow-down-short neg ms-1"></i><span class="neg diff-small">OUT</span>'
          : "");
        const captain = type === "drivers" && code === roster.captain;
        html += `<div class="hub-row price-row">
          <div class="driver-tag" style="border-color:var(--${color})">${escapeHtml(code)}${
            captain ? '<span class="x2">X2</span>' : ""
          }${arrows}</div>
          <div>${initPrice.toFixed(1)}M</div>
          <div class="price-curr-cell">${currentPriceHtml}</div>
        </div>`;
        nextTransfers.forEach((transfer) => emit(transfer.in, true));
      };

      const orderedCodes = type === "drivers"
        ? sortDriverCodesByPrice(codes, (code) =>
            season.prices?.drivers?.[code] ?? catalog[code]?.init_price ?? 0)
        : codes;
      orderedCodes.forEach((code) => emit(rootOf(code)));
      return html;
    };

    const historyDetailIds = {};
    const historyStandingRows = ranked.map((seasonPlayer, playerIndex) => {
      const hasCatalogMetadata = (catalog) =>
        !!catalog &&
        typeof catalog === "object" &&
        !Array.isArray(catalog) &&
        typeof catalog.name === "string" &&
        catalog.name.trim().length > 0 &&
        catalog.init_price != null &&
        Number.isFinite(Number(catalog.init_price));

      const roster = seasonPlayer.roster;
      let canExpand = !!roster &&
        !!drivers &&
        !!constructors &&
        Array.isArray(roster.drivers) &&
        roster.drivers.length > 0 &&
        Array.isArray(roster.constructors) &&
        roster.constructors.length > 0 &&
        typeof roster.captain === "string" &&
        roster.captain.length > 0 &&
        hasCatalogMetadata(drivers[roster.captain]);

      if (canExpand) {
        for (const code of roster.drivers) {
          if (typeof code !== "string" || code.length === 0 || !hasCatalogMetadata(drivers[code])) {
            canExpand = false;
            break;
          }
        }
      }
      if (canExpand) {
        for (const code of roster.constructors) {
          if (typeof code !== "string" || code.length === 0 || !hasCatalogMetadata(constructors[code])) {
            canExpand = false;
            break;
          }
        }
      }

      const detailId = `history-detail-${season.year}-${playerIndex}`;
      let detail = "";

      if (canExpand) {
        const captain = roster.captain || null;
        const playerTransfers = fantasyTransfersForTeam(roster, season.transfers, seasonRounds);
        const rosterDrivers = [...new Set([captain, ...(roster.drivers ?? [])].filter(Boolean))];
        const driverRows = renderRosterRows(
          rosterDrivers,
          "drivers",
          roster,
          playerTransfers,
        );
        const constructorRows = renderRosterRows(
          roster.constructors ?? [],
          "constructors",
          roster,
          playerTransfers,
        );
        const initTotal = rosterDrivers.reduce(
          (sum, code) => sum + Number(drivers[code]?.init_price ?? 0), 0
        ) + (roster.constructors ?? []).reduce(
          (sum, code) => sum + Number(constructors[code]?.init_price ?? 0), 0
        );
        const finalRoster = season.finalRosters?.[seasonPlayer.code] ?? roster;
        const finalDrivers = [...new Set([
          finalRoster.captain,
          ...(finalRoster.drivers ?? []),
        ].filter(Boolean))];
        const currentPrices = [
          ...finalDrivers.map((code) => season.prices?.drivers?.[code]),
          ...(finalRoster.constructors ?? []).map((code) =>
            season.prices?.constructors?.[code]
          ),
        ];
        const currentTotal = currentPrices.every(Number.isFinite)
          ? currentPrices.reduce((sum, price) => sum + price, 0)
          : null;
        const currentTotalHtml = currentTotal == null
          ? "—"
          : `${diffHtml(currentTotal - initTotal, true)}<span>${currentTotal.toFixed(1)}M</span>`;
        const transferRows = renderTransferRowsHtml(
          playerTransfers,
          season.transfers,
          seasonRounds,
          drivers,
        );

        detail = `<div class="standings-detail" id="${detailId}" role="region" aria-label="Roster details for ${escapeHtml(seasonPlayer.code)}" hidden>
          ${renderTeamNameSection(seasonPlayer.name)}
          <div class="hub-row price-row hub-row-hd">
            <div>DRIVER</div><div>INIT</div><div>CURR</div>
          </div>
          ${driverRows}
          <div class="hub-row price-row hub-row-hd detail-section-sep">
            <div>CONSTRUCTOR</div><div>INIT</div><div>CURR</div>
          </div>
          ${constructorRows}
          <div class="detail-total">
            <div class="detail-total-col detail-total-label">TOTAL</div>
            <div class="detail-total-col"><div class="detail-total-val">${initTotal.toFixed(1)}M</div></div>
            <div class="detail-total-col"><div class="detail-total-val detail-total-curr">${currentTotalHtml}</div></div>
          </div>
          ${transferRows}
          <div class="detail-copy-row">
            <button class="price-toggle" data-copy="${rosterDrivers.map(escapeHtml).join("+")}" onclick="copyTeamClipboard(this)">
              <span class="d-flex flex-column align-items-center lh-sm"><span><i class="bi bi-clipboard me-1"></i>COPY</span><span>DRIVERS</span></span>
            </button>
            <button class="price-toggle" data-copy="${(roster.constructors ?? []).map(escapeHtml).join("+")}" onclick="copyTeamClipboard(this)">
              <span class="d-flex flex-column align-items-center lh-sm"><span><i class="bi bi-clipboard me-1"></i>COPY</span><span>CONSTRUCTORS</span></span>
            </button>
          </div>
        </div>`;
      }

      historyDetailIds[seasonPlayer.code] = canExpand ? detailId : null;
      return { ...seasonPlayer, detailHtml: detail };
    });
    currentHistoryStandingsCtx = { players: historyStandingRows, detailIds: historyDetailIds };

    const statsCtx = buildHistoryStatsCtx(season.year);
    currentHistoryStatsCtx = statsCtx;
    const doneRounds = statsCtx
      ? statsCtx.rounds.filter((r) => statsCtx.isRoundComplete(r) || statsCtx.isRoundPartial(r))
      : [];
    const seasonStatsHtml = statsCtx && doneRounds.length
      ? `<div class="history-season-stats">
          ${buildSeasonRecords(statsCtx.players, doneRounds, statsCtx)}
          ${buildPlayerFilter(statsCtx)}
          ${buildStatsShortcuts(statsCtx)}
          ${buildDriverStats(doneRounds, statsCtx)}
          ${buildConstructorStats(doneRounds, statsCtx)}
          ${buildPlayerStats(doneRounds, statsCtx)}
          <div class="mt-4">${buildSeasonTeamInsights(statsCtx)}</div>
          ${buildTeamBuilder(statsCtx)}
        </div>`
      : "";

    const overviewHtml = ranked.length
      ? `<div id="hist-standings-wrap"></div>
        ${statsCtx?.rounds?.length ? `<div class="label mt-4 mb-2"><i class="bi bi-r-square me-2"></i>RACE_EXPLORER</div>
          <div class="carousel-wrap">
            <div class="carousel-controls">
              <button type="button" class="c-arrow" data-history-race-shift="-3" aria-label="Previous races"><i class="bi bi-chevron-left"></i></button>
              <div class="scrubber" data-history-race-scrubber><div class="scrubber-track"><div class="scrubber-fill"></div><div class="scrubber-thumb"></div></div></div>
              <button type="button" class="c-arrow" data-history-race-shift="3" aria-label="Next races"><i class="bi bi-chevron-right"></i></button>
            </div>
            <div id="hist-carousel" class="carousel">${statsCtx.rounds.map((r, i) => {
              const isComplete = statsCtx.isRoundComplete(r);
              const status = isComplete ? 'completed' : r.status === 'cancelled' ? 'cancelled' : statsCtx.results[r.id] ? 'current' : 'upcoming';
              return buildRaceCard(r, status, i === 0, {
                dataAttribute: 'data-history-round', role: 'button', tabindex: '0',
              });
            }).join('')}</div>
          </div>
          <div id="hist-hub-wrap" class="mt-3"></div>` : ''}`
      : '<div class="history-record-empty muted">NO_STANDINGS</div>';

    return `<section class="history-season mb-4">
      <nav class="nav-tabs-db history-season-tabs pt-3 mb-0" aria-label="Season views">
        <button class="nav-tab active" type="button" data-history-tab="overview"><i class="bi bi-grid"></i><span>OVERVIEW</span></button>
        <button class="nav-tab" type="button" data-history-tab="stats"><i class="bi bi-graph-up"></i><span>STATISTICS</span></button>
        <button class="nav-tab" type="button" data-history-tab="h2h"><i class="bi bi-arrows-collapse"></i><span>HEAD-TO-HEAD</span></button>
      </nav>
      <div class="history-season-pane active mt-4" data-history-pane="overview">${overviewHtml}</div>
      <div class="history-season-pane mt-4" data-history-pane="stats">${seasonStatsHtml || '<div class="stats-empty label">NO_DATA_YET</div>'}</div>
      <div class="history-season-pane mt-4" data-history-pane="h2h">${statsCtx
        ? '<div id="hist-h2h-wrap"></div>'
        : '<div class="stats-empty label">NO_DATA_YET</div>'}</div>
    </section>`;
  };

  const titleOrdinalByYear = new Map();
  const titleCountsByPlayer = new Map();
  for (const season of [...model.seasons].sort((a, b) => a.year - b.year)) {
        const champion = season.standings.find((standing) => standing.rank === 1);
        if (!champion) continue;
        const titleCount = (titleCountsByPlayer.get(champion.code) ?? 0) + 1;
        titleCountsByPlayer.set(champion.code, titleCount);
        titleOrdinalByYear.set(season.year, titleCount);
  }
  let selectedHistoryYear = model.seasons[0]?.year ?? null;
  const historyYearCards = model.seasons.map((season) => {
        const standings = season.standings ?? [];
        const champion = standings.find((standing) => standing.rank === 1);
        const selected = season.year === selectedHistoryYear;
        const isLegacy = season.type === "legacy";
        return `<div class="history-year-card${selected ? " active" : ""}"
            data-season-year="${escapeHtml(season.year)}" role="button" tabindex="0" aria-pressed="${selected}">
            ${isLegacy ? '<span class="history-year-card-legacy">LEGACY</span>' : ""}
            <span class="history-year-card-year">${escapeHtml(season.year)}</span>
            <span class="history-year-card-winner">
              ${champion ? `${escapeHtml(champion.code)}<span class="history-year-card-title"><i class="bi bi-trophy-fill history-year-card-trophy" aria-hidden="true"></i>x${escapeHtml(titleOrdinalByYear.get(season.year))}</span>` : "NO_STANDINGS"}
            </span>
          </div>`;
  }).join("");
  const historySeasonExplorer = model.seasons.length
        ? `<div class="history-season-explorer">
            <div class="history-year-wheel" id="history-year-wheel" role="group" aria-label="Season picker">${historyYearCards}</div>
          </div>`
        : '<div class="history-record-empty muted">NO_DATA</div>';
  const initialHistorySeason = model.seasons.find(
        (season) => season.year === selectedHistoryYear
  );
  const historySeasonDetail = initialHistorySeason
        ? `<div id="history-selected-season">${renderSeasonSection(initialHistorySeason)}</div>`
        : "";

  const bindHistoryDetailRow = (row) => {
    const activate = () => globalThis.toggleHistoryDetail(row.getAttribute("aria-controls"), row);
    row.addEventListener("click", activate);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  };
  const bindSeasonDetailRows = (root) => {
    if (root?.querySelector("#hist-standings-wrap") && currentHistoryStandingsCtx) {
      renderStandings(currentHistoryStandingsCtx, "hist-standings-wrap");
    }
    root?.querySelectorAll(".history-standing-main--expand").forEach(bindHistoryDetailRow);
    root?.querySelectorAll("[data-history-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const tab = button.dataset.historyTab;
        root.querySelectorAll("[data-history-tab]").forEach((item) => item.classList.toggle("active", item === button));
        root.querySelectorAll("[data-history-pane]").forEach((pane) => pane.classList.toggle("active", pane.dataset.historyPane === tab));
      });
    });
    root?.querySelectorAll("[data-history-round]").forEach((button) => {
      const select = () => {
        root.querySelectorAll("[data-history-round]").forEach((item) => item.classList.toggle("active", item === button));
      centerScrollItem(raceCarousel, button);
        renderHub(currentHistoryStatsCtx, "hist-hub-wrap", button.dataset.historyRound);
      };
      button.addEventListener("click", select);
      button.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); }
      });
    });
    const raceCarousel = root?.querySelector("#hist-carousel");
    const raceScrubber = root?.querySelector("[data-history-race-scrubber]");
    const syncHistoryRaceScrubber = () => {
      if (!raceCarousel || !raceScrubber) return;
      const max = raceCarousel.scrollWidth - raceCarousel.clientWidth;
      const progress = max > 0 ? (raceCarousel.scrollLeft / max) * 100 : 0;
      raceScrubber.querySelector(".scrubber-fill").style.width = `${progress}%`;
      raceScrubber.querySelector(".scrubber-thumb").style.left = `${progress}%`;
    };
    raceCarousel?.addEventListener("scroll", syncHistoryRaceScrubber, { passive: true });
    root?.querySelectorAll("[data-history-race-shift]").forEach((button) => {
      button.addEventListener("click", () => {
        raceCarousel?.scrollBy({ left: Number(button.dataset.historyRaceShift) * 114, behavior: "smooth" });
      });
    });
    raceScrubber?.addEventListener("click", (event) => {
      const bounds = raceScrubber.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      if (raceCarousel) raceCarousel.scrollLeft = ratio * (raceCarousel.scrollWidth - raceCarousel.clientWidth);
      syncHistoryRaceScrubber();
    });
    requestAnimationFrame(() => {
      centerScrollItem(raceCarousel, root?.querySelector("[data-history-round].active"), "auto");
      syncHistoryRaceScrubber();
    });
    const firstRound = root?.querySelector("[data-history-round]");
    if (firstRound && currentHistoryStatsCtx) renderHub(currentHistoryStatsCtx, "hist-hub-wrap", firstRound.dataset.historyRound);
    if (root?.querySelector("#hist-h2h-wrap") && currentHistoryStatsCtx) {
      renderH2H(currentHistoryStatsCtx, "hist-h2h-wrap");
    }
  };
  const selectHistorySeason = (year, center = true) => {
    const season = model.seasons.find((entry) => entry.year === year);
    if (!season) return;

    selectedHistoryYear = year;
    const detail = wrap.querySelector("#history-selected-season");
    if (detail) detail.innerHTML = renderSeasonSection(season);
    bindSeasonDetailRows(detail);

    wrap.querySelectorAll(".history-year-card").forEach((card) => {
      const selected = Number(card.dataset.seasonYear) === year;
      card.classList.toggle("active", selected);
      card.setAttribute("aria-pressed", String(selected));
    });

    if (center) {
      const wheel = wrap.querySelector("#history-year-wheel");
      const cards = [...wrap.querySelectorAll(".history-year-card")];
      const activeCard = cards.find((card) => Number(card.dataset.seasonYear) === year);
      const isFirst = activeCard && cards[0] === activeCard;
      const isLast = activeCard && cards[cards.length - 1] === activeCard;
      const axis = isFirst ? "y-top" : isLast ? "y-bottom" : "y";
      centerScrollItem(wheel, activeCard, "smooth", axis);
    }
  };
  wrap.innerHTML = `
        <section class="mb-4 mt-4">
            <div class="label mt-4 mb-2"><i class="bi bi-trophy me-2"></i>ALL_TIME_POINTS</div>
            <div class="b">
                <div class="standings-header history-all-time-header">
                    <div class="label text-center">#</div><div class="label">PLAYER</div>
                    <div class="label text-right">PTS</div><div class="label text-right">GAP</div>
                </div>
                ${allTimeRows || '<div class="history-record-empty muted">NO_DATA</div>'}
            </div>
        </section>
        <section class="mb-4">
            <div class="label mt-4 mb-2"><i class="bi bi-trophy me-2"></i>CHAMPIONSHIP_WINS</div>
            ${championshipWinsHtml}
            <div class="label mt-4 mb-2"><i class="bi bi-award me-2"></i>CHAMPIONSHIP_RECORDS</div>
            ${summaryGrid}
        </section>
        <div class="label history-section-label mt-4 mb-2">
          <span><i class="bi bi-calendar3 me-2"></i>SEASON_EXPLORER</span>
          <div class="history-season-label-controls">
            <button type="button" class="history-wheel-btn" data-history-year-shift="-1" aria-label="Previous season"><i class="bi bi-chevron-up" aria-hidden="true"></i></button>
            <button type="button" class="history-wheel-btn" data-history-year-shift="1" aria-label="Next season"><i class="bi bi-chevron-down" aria-hidden="true"></i></button>
            <button type="button" id="btn-goto-history-recent" data-history-go-recent class="btn-goto-current" style="display:none">
              <i class="bi bi-record-circle me-1"></i>RECENT
            </button>
          </div>
        </div>
        ${historySeasonExplorer}
        ${historySeasonDetail}`;

  bindSeasonDetailRows(wrap.querySelector("#history-selected-season"));
  wrap.querySelectorAll(".history-all-time-main").forEach(bindHistoryDetailRow);
  wrap.querySelectorAll(".history-wins-row").forEach(bindHistoryDetailRow);
  wrap.querySelectorAll(".history-year-card").forEach((card) => {
    card.addEventListener("click", () => {
      selectHistorySeason(Number(card.dataset.seasonYear));
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectHistorySeason(Number(card.dataset.seasonYear));
      }
    });
  });

  const yearWheel = wrap.querySelector("#history-year-wheel");
  const recentSeasonButton = wrap.querySelector("[data-history-go-recent]");
  let yearWheelScrollTimer = null;
  const updateYearWheelEdge = () => {
    if (!yearWheel) return;
    const max = yearWheel.scrollHeight - yearWheel.clientHeight;
    yearWheel.classList.toggle("at-start", yearWheel.scrollTop <= 2);
    yearWheel.classList.toggle("at-end", max <= 2 || yearWheel.scrollTop >= max - 2);
  };
  const updateRecentSeasonButton = () => {
    if (yearWheel) updateYearWheelEdge();
    if (!recentSeasonButton || !yearWheel) return;
    const recentCard = [...yearWheel.querySelectorAll(".history-year-card")]
      .find((card) => Number(card.dataset.seasonYear) === Number(newestSeasonYear));
    if (!recentCard) {
      recentSeasonButton.style.display = "none";
      return;
    }
    const wheelRect = yearWheel.getBoundingClientRect();
    const cardRect = recentCard.getBoundingClientRect();
    const isVisible = cardRect.top < wheelRect.bottom && cardRect.bottom > wheelRect.top;
    recentSeasonButton.style.display = isVisible ? "none" : "inline-flex";
  };
  const selectCenteredSeason = () => {
    if (!yearWheel) return;
    const cards = [...yearWheel.querySelectorAll(".history-year-card")];
    if (!cards.length) return;
    const wheelRect = yearWheel.getBoundingClientRect();
    const center = wheelRect.top + wheelRect.height / 2;
    const centered = cards.reduce((closest, card) => {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - center);
      return !closest || distance < closest.distance ? { card, distance } : closest;
    }, null)?.card;
    const year = Number(centered?.dataset.seasonYear);
    if (Number.isFinite(year) && year !== selectedHistoryYear) selectHistorySeason(year, false);
  };
  yearWheel?.addEventListener("scroll", () => {
    updateRecentSeasonButton();
    clearTimeout(yearWheelScrollTimer);
    yearWheelScrollTimer = setTimeout(selectCenteredSeason, 140);
  }, { passive: true });
  recentSeasonButton?.addEventListener("click", () => {
    if (newestSeasonYear !== null) selectHistorySeason(newestSeasonYear);
  });
  wrap.querySelectorAll("[data-history-year-shift]").forEach((button) => {
    button.addEventListener("click", () => {
      const cards = [...(yearWheel?.querySelectorAll(".history-year-card") ?? [])];
      const index = cards.findIndex((card) => Number(card.dataset.seasonYear) === selectedHistoryYear);
      const next = cards[index + Number(button.dataset.historyYearShift || 0)];
      if (next) selectHistorySeason(Number(next.dataset.seasonYear));
    });
  });
  yearWheel?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const cards = [...yearWheel.querySelectorAll(".history-year-card")];
    const focusedIndex = cards.indexOf(event.target.closest(".history-year-card"));
    const selectedIndex = cards.findIndex((card) =>
      Number(card.dataset.seasonYear) === selectedHistoryYear
    );
    const index = focusedIndex >= 0 ? focusedIndex : selectedIndex;
    const next = cards[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    selectHistorySeason(Number(next.dataset.seasonYear));
    next.focus();
  });
  requestAnimationFrame(() => {
    const cards = [...(yearWheel?.querySelectorAll(".history-year-card") ?? [])];
    const selectedCard = yearWheel?.querySelector(
      `.history-year-card[data-season-year="${selectedHistoryYear}"]`
    );
    const isFirst = selectedCard && cards[0] === selectedCard;
    const isLast = selectedCard && cards[cards.length - 1] === selectedCard;
    const axis = isFirst ? "y-top" : isLast ? "y-bottom" : "y";
    centerScrollItem(yearWheel, selectedCard, "auto", axis);
    updateRecentSeasonButton();
  });
};

globalThis.toggleHistoryDetail = function toggleHistoryDetail(id, rowEl) {
  const detail = document.getElementById(id);
  const chevron = rowEl?.querySelector(".s-chevron");
  if (!detail) return;
  const isOpen = detail.classList.toggle("open");
  detail.hidden = !isOpen;
  chevron?.classList.toggle("open", isOpen);
  rowEl?.setAttribute("aria-expanded", String(isOpen));
};
