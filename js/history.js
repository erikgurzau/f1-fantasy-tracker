globalThis.renderHistory = function renderHistory() {
  const wrap = document.getElementById("history-wrap");
  if (!wrap) return;

  const currentSeason = {
    year: REG.season,
    standings: league().players.map((p) => ({
      code: p.code,
      name: p.name,
      rank: p.rank,
      points: p.totalPts,
      roster: p.team,
      transfers: p.transfers,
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

  if (model.longestPodiumStreak) {
    summaryCards.push({
      icon: "bi-award",
      tone: "warn",
      label: "LONGEST_PODIUM_STREAK",
      value: model.longestPodiumStreak.length,
      unit: model.longestPodiumStreak.length === 1 ? "SEASON" : "SEASONS",
      subs: model.longestPodiumStreak.leaders.map((leader) => ({
        code: leader.code,
        extra: `${leader.startYear}-${leader.endYear}`,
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

  const renderSummarySubs = (card) => card.subs.map((player) => {
      const extra = player.extra ? escapeHtml(player.extra) : "";
      return `<span class="rec-sub-row">
        <span class="rec-sub"><span class="fw-bold">${escapeHtml(player.code)}</span></span>
        ${extra ? `<span class="rec-sub-extra muted text-uppercase">${extra}</span>` : ""}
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
  const championshipWinsHtml = championshipWinsCard
    ? `<div class="banner history-championship-wins mb-4">
        ${championshipStandings.length ? `
        <div class="history-wins-board">
          ${championshipStandings.map((player) => {
            const rank = championshipWinsCard.subs.indexOf(player) + 1;
            const barWidth = championshipWinsCard.value > 0
              ? Math.min(100, player.titles / championshipWinsCard.value * 100)
              : 0;
            return `<div class="history-wins-row">
              <span class="history-wins-rank">#${rank}</span>
              <span class="history-wins-code">${escapeHtml(player.code)}</span>
              <span class="history-wins-bar"><span style="width:${barWidth}%"></span></span>
              <span class="history-wins-value${rank === 1 ? " history-wins-value--leader" : ""}">${escapeHtml(player.titles)}<small>TITLES</small></span>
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

  const renderSeasonSection = (season) => {
    const ranked = [...(season.standings ?? [])].sort((a, b) =>
      (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
    );
    const drivers = season.drivers ?? null;
    const constructors = season.constructors ?? null;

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
        const initPrice = Number(item.init_price);
        const currentPrice = season.prices?.[type]?.[code];
        const currentPriceHtml = Number.isFinite(currentPrice)
          ? `${diffHtml(currentPrice - initPrice, true)}<span>${currentPrice.toFixed(1)}M</span>`
          : "—";
        const color = type === "drivers"
          ? tagColor(code, item?.constructor)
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

      codes.forEach((code) => emit(rootOf(code)));
      return html;
    };

    const standingRows = ranked.map((seasonPlayer, playerIndex) => {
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
        const rosterDrivers = [...new Set([captain, ...(roster.drivers ?? [])].filter(Boolean))];
        const driverRows = renderRosterRows(
          rosterDrivers,
          "drivers",
          roster,
          seasonPlayer.transfers,
        );
        const constructorRows = renderRosterRows(
          roster.constructors ?? [],
          "constructors",
          roster,
          seasonPlayer.transfers,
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
        const transferRows = (seasonPlayer.transfers ?? [])
          .filter((transfer) => transfer?.out || transfer?.captain)
          .map((transfer) => {
            if (transfer.captain && !transfer.out && !transfer.in) {
              return `<div class="hub-row price-row">
                <div class="driver-tag" style="border-color:var(--${tagColor(transfer.captain, drivers[transfer.captain]?.constructor)})">${escapeHtml(transfer.captain)} <span class="history-transfer-label">CAPTAIN</span></div>
                <div></div>
                <div class="text-right">${escapeHtml(transfer.round ? String(transfer.round).replace(/[-_]/g, " ").toUpperCase() : "")}</div>
              </div>`;
            }
            const outCode = transfer.out || "";
            const inCode = transfer.in || "";
            const outColor = drivers[outCode]
              ? tagColor(outCode, drivers[outCode].constructor)
              : tagColor(outCode, outCode);
            const inColor = drivers[inCode]
              ? tagColor(inCode, drivers[inCode].constructor)
              : tagColor(inCode, inCode);
            const round = season.year === REG.season
              ? REG.rounds.find((item) => item.id === transfer.round)
              : null;
            const roundLabel = round
              ? `<img src="https://flagcdn.com/w40/${escapeHtml(round.cc ?? "un")}.png" width="16" height="11" class="flag-inline me-1">R${escapeHtml(round.n)}`
              : transfer.round
                ? `ROUND · ${escapeHtml(String(transfer.round).replace(/[-_]/g, " ").toUpperCase())}`
                : "";
            return `<div class="hub-row price-row">
              <div class="d-flex align-items-center"><div class="driver-tag" style="border-color:var(--${outColor})">${escapeHtml(outCode)}</div><i class="bi bi-arrow-down-short neg ms-1"></i><span class="neg diff-small">OUT</span></div>
              <div class="d-flex align-items-center justify-content-end"><div class="driver-tag" style="border-color:var(--${inColor})">${escapeHtml(inCode)}</div><i class="bi bi-arrow-up-short pos ms-1"></i><span class="pos diff-small">IN</span></div>
              <div class="d-flex align-items-center justify-content-end">${roundLabel}</div>
            </div>`;
          }).join("");

        detail = `<div class="standings-detail" id="${detailId}" role="region" aria-label="Roster details for ${escapeHtml(seasonPlayer.code)}" hidden>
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
          ${transferRows ? `
          <div class="hub-row price-row hub-row-hd detail-section-sep">
              <div>TRANSFERS</div><div></div><div class="text-end">ROUND</div>
          </div>
          ${transferRows}` : ""}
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

      const seasonLeaderPoints = ranked[0]?.points ?? 0;
      const pointsGap = seasonPlayer.points - seasonLeaderPoints;
      const gapHtml = seasonPlayer.rank === 1
        ? '<span class="pos gap-leader">LEADER</span>'
        : `<span class="neg">${escapeHtml(pointsGap)}</span>`;

      return `<div class="standings-row${seasonPlayer.rank === 1 ? " standings-row--leader" : ""}">
        <div class="standings-main${canExpand ? " history-standing-main--expand" : ""}"
          data-player-code="${escapeHtml(seasonPlayer.code)}"
          ${canExpand ? `role="button" tabindex="0" aria-expanded="false" aria-controls="${detailId}" aria-label="Show roster details for ${escapeHtml(seasonPlayer.code)}"` : ""}>
          <div class="s-rank-wrap"><div class="s-rank">${escapeHtml(seasonPlayer.rank)}</div></div>
          <div class="s-name"><div class="s-name-inner"><div class="s-code">${escapeHtml(seasonPlayer.code)}</div>${seasonPlayer.name ? `<div class="s-player-name">${escapeHtml(seasonPlayer.name)}</div>` : ""}</div></div>
          <div class="s-pts${seasonPlayer.rank === 1 ? " leader-pts" : ""}">${escapeHtml(seasonPlayer.points)}</div>
          <div class="s-wins">${seasonPlayer.wins ?? "—"}</div>
          <div class="s-gap">${gapHtml}</div>
          ${canExpand ? '<i class="bi bi-chevron-down s-chevron ms-2"></i>' : ""}
        </div>
        ${detail}
      </div>`;
    }).join("");

    return `<section class="history-season mb-4 mt-4">
            ${
      ranked.length
        ? `<div class="b">
                    <div class="standings-header">
                      <div class="label text-center">#</div><div class="label">PLAYER</div>
                      <div class="label text-right">PTS</div><div class="label text-right">W</div>
                      <div class="label text-right">GAP</div>
                    </div>
                    ${standingRows}
                   </div>`
        : '<div class="history-record-empty muted">NO_STANDINGS</div>'
    }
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
  const newestSeasonYear = model.seasons[0]?.year ?? null;
  let selectedHistoryYear = model.seasons[0]?.year ?? null;
  const historyYearCards = model.seasons.map((season) => {
        const standings = season.standings ?? [];
        const champion = standings.find((standing) => standing.rank === 1);
        const selected = season.year === selectedHistoryYear;
        const isNewest = season.year === newestSeasonYear;
        const isCompleted = !isNewest || (
          Number(season.year) === Number(REG.season) && isSeasonOver()
        );
        const isLegacy = Number(season.year) < Number(REG.season);
        return `<button type="button" class="history-year-card${selected ? " active" : ""}${isCompleted ? " is-completed" : ""}"
            data-season-year="${escapeHtml(season.year)}" aria-pressed="${selected}">
            <span class="history-year-card-year">
              <span class="dot ${isCompleted ? "dot-completed" : "dot-current"}"></span>
              ${escapeHtml(season.year)}
              ${isLegacy ? '<span class="history-year-card-legacy">LEGACY</span>' : ""}
            </span>
            <span class="history-year-card-winner">${champion ? escapeHtml(champion.code) : "NO_STANDINGS"}</span>
            ${champion ? `<span class="history-year-card-title text-muted">TITLE_NR_${titleOrdinalByYear.get(season.year)}</span>` : ""}
            <span class="history-year-card-status">${isCompleted ? "COMPLETED" : "CURRENT"}</span>
          </button>`;
  }).join("");
  const historySeasonExplorer = model.seasons.length
        ? `<div class="history-season-explorer">
            <div class="history-year-controls">
              <button type="button" class="c-arrow" data-history-year-shift="-3" aria-label="Previous seasons">
                <i class="bi bi-chevron-left"></i>
              </button>
              <div class="scrubber history-year-scrubber" id="history-year-scrubber"
                   role="slider" aria-label="Browse seasons" aria-valuemin="0" aria-valuemax="100"
                   aria-valuenow="0" tabindex="0">
                <div class="scrubber-track">
                  <div class="scrubber-fill"></div>
                  <div class="scrubber-thumb"></div>
                </div>
              </div>
              <button type="button" class="c-arrow" data-history-year-shift="3" aria-label="Next seasons">
                <i class="bi bi-chevron-right"></i>
              </button>
            </div>
            <div class="history-year-carousel" id="history-year-carousel">${historyYearCards}</div>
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
    root?.querySelectorAll(".history-standing-main--expand").forEach(bindHistoryDetailRow);
  };
  const selectHistorySeason = (year) => {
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

    const activeCard = [...wrap.querySelectorAll(".history-year-card")]
      .find((card) => Number(card.dataset.seasonYear) === year);
    activeCard?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };
  wrap.innerHTML = `
        <section class="mb-4 mt-4">
            <div class="label mb-3"><i class="bi bi-trophy me-2"></i>ALL_TIME_POINTS</div>
            <div class="b">
                <div class="standings-header history-all-time-header">
                    <div class="label text-center">#</div><div class="label">PLAYER</div>
                    <div class="label text-right">PTS</div><div class="label text-right">GAP</div>
                </div>
                ${allTimeRows || '<div class="history-record-empty muted">NO_DATA</div>'}
            </div>
        </section>
        <section class="mb-4">
            <div class="label mb-3"><i class="bi bi-trophy me-2"></i>CHAMPIONSHIP_WINS</div>
            ${championshipWinsHtml}
            <div class="label mb-3"><i class="bi bi-award me-2"></i>CHAMPIONSHIP_RECORDS</div>
            ${summaryGrid}
        </section>
        <div class="label mb-3" style="display:flex;justify-content:space-between;align-items:center;min-height:1.6rem">
          <span><i class="bi bi-calendar3 me-2"></i>SEASON_EXPLORER</span>
          <button type="button" id="btn-goto-history-recent" data-history-go-recent class="btn-goto-current" style="display:none">
            <i class="bi bi-record-circle me-1"></i>RECENT
          </button>
        </div>
        ${historySeasonExplorer}
        ${historySeasonDetail}`;

  bindSeasonDetailRows(wrap.querySelector("#history-selected-season"));
  wrap.querySelectorAll(".history-all-time-main").forEach(bindHistoryDetailRow);
  wrap.querySelectorAll(".history-year-card").forEach((card) => {
    card.addEventListener("click", () => {
      selectHistorySeason(Number(card.dataset.seasonYear));
    });
  });

  const yearCarousel = wrap.querySelector("#history-year-carousel");
  const yearScrubber = wrap.querySelector("#history-year-scrubber");
  const recentSeasonButton = wrap.querySelector("[data-history-go-recent]");
  const updateRecentSeasonButton = () => {
    if (!recentSeasonButton || !yearCarousel) return;
    const recentCard = [...yearCarousel.querySelectorAll(".history-year-card")]
      .find((card) => Number(card.dataset.seasonYear) === Number(newestSeasonYear));
    if (!recentCard) {
      recentSeasonButton.style.display = "none";
      return;
    }
    const carouselRect = yearCarousel.getBoundingClientRect();
    const cardRect = recentCard.getBoundingClientRect();
    const isVisible = cardRect.left < carouselRect.right && cardRect.right > carouselRect.left;
    recentSeasonButton.style.display = isVisible ? "none" : "inline-flex";
  };
  const syncHistoryYearScrubber = () => {
    if (!yearCarousel || !yearScrubber) return;
    const max = yearCarousel.scrollWidth - yearCarousel.clientWidth;
    const progress = max > 0 ? (yearCarousel.scrollLeft / max) * 100 : 0;
    yearScrubber.querySelector(".scrubber-fill").style.width = `${progress}%`;
    yearScrubber.querySelector(".scrubber-thumb").style.left = `${progress}%`;
    yearScrubber.setAttribute("aria-valuenow", String(Math.round(progress)));
  };
  yearCarousel?.addEventListener("scroll", () => {
    syncHistoryYearScrubber();
    updateRecentSeasonButton();
  }, { passive: true });
  recentSeasonButton?.addEventListener("click", () => {
    if (newestSeasonYear !== null) selectHistorySeason(newestSeasonYear);
  });
  wrap.querySelectorAll("[data-history-year-shift]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!yearCarousel) return;
      const cardWidth = yearCarousel.querySelector(".history-year-card")?.getBoundingClientRect().width ?? 0;
      const gap = Number.parseFloat(getComputedStyle(yearCarousel).gap) || 0;
      yearCarousel.scrollBy({
        left: Number(button.dataset.historyYearShift) * (cardWidth + gap),
        behavior: "smooth",
      });
    });
  });
  yearScrubber?.addEventListener("click", (event) => {
    if (!yearCarousel) return;
    const rect = yearScrubber.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    yearCarousel.scrollTo({
      left: progress * (yearCarousel.scrollWidth - yearCarousel.clientWidth),
      behavior: "smooth",
    });
  });
  yearScrubber?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const cardWidth = yearCarousel?.querySelector(".history-year-card")?.getBoundingClientRect().width ?? 0;
    const gap = yearCarousel ? Number.parseFloat(getComputedStyle(yearCarousel).gap) || 0 : 0;
    yearCarousel?.scrollBy({
      left: (event.key === "ArrowRight" ? 1 : -1) * (cardWidth + gap),
      behavior: "smooth",
    });
  });
  requestAnimationFrame(() => {
    syncHistoryYearScrubber();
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
