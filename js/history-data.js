globalThis.HistoryModel = {
  build(championshipKey, historyData, currentSeason, pointsByYear = {}) {
    const seasonsByYear = new Map();
    const activeYear = currentSeason?.year;
    const liveByCode = new Map(
      (currentSeason?.standings ?? []).map((player) => [player.code, player])
    );
    const normalizeStandings = (standings) =>
      standings
        .map((standing, index) => ({ standing, index }))
        .filter(({ standing }) =>
          Number.isFinite(standing.points) || Boolean(standing.roster)
        )
        .sort((a, b) =>
          b.standing.points - a.standing.points || a.index - b.index
        )
        .map(({ standing }, index) => ({
          code: standing.code,
          ...(standing.name ? { name: standing.name } : {}),
          points: standing.points,
          rank: index + 1,
          ...(standing.roster ? { roster: standing.roster } : {}),
        }));

    for (const [yearText, yearData] of Object.entries(historyData ?? {})) {
      const year = Number(yearText);
      if (!Number.isFinite(year) || !yearData ||
          !Array.isArray(yearData.championships)) continue;

      const championship = yearData.championships.find(
        (entry) => entry?.key === championshipKey
      );
      if (!championship) continue;

      const archivedPlayers = championship.players ?? [];
      const archivedCodes = new Set(
        archivedPlayers.map((player) => player.code)
      );
      const standings = [];

      for (const player of archivedPlayers) {
        const live = liveByCode.get(player.code);
        const isActiveYear = year === activeYear;
        const roster = player.team
          || (isActiveYear ? (live?.roster || live?.team) : undefined);
        const standing = {
          code: player.code,
          points: player.points != null
            ? player.points
            : (isActiveYear ? live?.points : undefined),
        };
        const name = player.name || (isActiveYear ? live?.name : undefined);
        if (name) standing.name = name;
        if (roster) standing.roster = roster;
        standings.push(standing);
      }

      if (year === activeYear) {
        for (const live of currentSeason?.standings ?? []) {
          if (archivedCodes.has(live.code)) continue;
          const standing = {
            code: live.code,
            points: live.points,
          };
          if (live.name) standing.name = live.name;
          const roster = live.roster || live.team;
          if (roster) standing.roster = roster;
          standings.push(standing);
        }
      }

      const season = {
        year,
        key: championship.key,
        name: championship.name,
        standings: normalizeStandings(standings),
        rounds: year === activeYear
          ? (currentSeason?.rounds ?? yearData.rounds ?? [])
          : (yearData.rounds ?? []),
        transfers: year === activeYear
          ? (currentSeason?.transfers ?? yearData.transfers ?? [])
          : (yearData.transfers ?? []),
      };
      if (yearData.type) season.type = yearData.type;
      if (yearData.drivers) season.drivers = yearData.drivers;
      if (yearData.constructors) season.constructors = yearData.constructors;
      seasonsByYear.set(year, season);
    }

    if (currentSeason?.year != null) {
      const archived = [
        ...(historyData?.[String(currentSeason.year)]?.championships ?? [])
      ]
        .find((entry) => entry?.key === championshipKey);
      if (!archived) {
        const standings = (currentSeason.standings ?? []).map((player) => {
          const standing = {
            code: player.code,
            points: player.points,
          };
          if (player.name) standing.name = player.name;
          const roster = player.roster
            ? player.roster
            : (player.team ? player.team : undefined);
          if (roster) standing.roster = roster;
          return standing;
        });
        const season = {
          year: currentSeason.year,
          key: championshipKey,
          standings: normalizeStandings(standings),
          rounds: currentSeason.rounds ?? [],
          transfers: currentSeason.transfers ?? [],
        };
        const yearData = historyData?.[String(currentSeason.year)];
        if (yearData?.type) season.type = yearData.type;
        if (yearData?.drivers) season.drivers = yearData.drivers;
        if (yearData?.constructors) {
          season.constructors = yearData.constructors;
        }
        seasonsByYear.set(currentSeason.year, season);
      }
    }

    const seasons = [...seasonsByYear.values()].sort((a, b) =>
      b.year - a.year
    );

    let bestRound = null;
    let bestWinStreak = null;
    for (const season of seasons) {
      const points = pointsByYear[String(season.year)];
      if (!points) continue;

      const roundIds = Object.keys(points).filter((roundId) => {
        const round = points[roundId];
        return round && typeof round === "object" &&
          (round.drivers || round.constructors);
      });
      const standingsWithTeams = season.standings.filter((standing) =>
        standing.roster &&
        Array.isArray(standing.roster.drivers) &&
        Array.isArray(standing.roster.constructors) &&
        typeof standing.roster.captain === "string"
      );
      const teams = new Map(standingsWithTeams.map((standing) => [
        standing.code,
        {
          captain: standing.roster.captain,
          drivers: [...standing.roster.drivers],
          constructors: [...standing.roster.constructors],
        },
      ]));
      const wins = new Map(standingsWithTeams.map((standing) => [
        standing.code,
        0,
      ]));
      const calculatedPoints = new Map(standingsWithTeams.map((standing) => [
        standing.code,
        0,
      ]));
      const winStreaks = new Map(standingsWithTeams.map((standing) => [
        standing.code,
        { length: 0, startRound: null },
      ]));
      const prices = { drivers: {}, constructors: {} };

      const roundScore = (team, round) => {
        let score = 0;
        for (const code of [team.captain, ...team.drivers]) {
          const points = Number(round.drivers?.[code]?.pts);
          if (Number.isFinite(points)) score += code === team.captain ? points * 2 : points;
        }
        for (const code of team.constructors) {
          const points = Number(round.constructors?.[code]?.pts);
          if (Number.isFinite(points)) score += points;
        }
        return score;
      };

      const seasonRounds = season.rounds
        ?? roundIds.map((id) => ({ id }));
      const roundById = new Map(seasonRounds.map((round, index) => [
        round.id,
        { ...round, n: round.n ?? index + 1 },
      ]));
      roundIds.forEach((roundId) => {
        const round = points[roundId];
        for (const standing of standingsWithTeams) {
          teams.set(standing.code, fantasyTeamAtRound(
            standing.roster,
            season.transfers,
            roundId,
            seasonRounds,
          ));
        }

        for (const code of Object.keys(season.drivers ?? {})) {
          const transferPrice = transferPriceAtRound(code, roundId, seasonRounds, season.transfers);
          if (transferPrice != null) prices.drivers[code] = transferPrice;
        }

        if (round.updated_to !== "r") return;

        for (const [code, result] of Object.entries(round.drivers ?? {})) {
          const price = Number(result?.price);
          if (Number.isFinite(price)) prices.drivers[code] = price;
        }
        for (const [code, result] of Object.entries(round.constructors ?? {})) {
          const price = Number(result?.price);
          if (Number.isFinite(price)) prices.constructors[code] = price;
        }

        const scores = standingsWithTeams.map((standing) => ({
          code: standing.code,
          points: roundScore(teams.get(standing.code), round),
        }));
        scores.forEach((entry) => {
          calculatedPoints.set(
            entry.code,
            calculatedPoints.get(entry.code) + entry.points,
          );
        });
        const highestScore = Math.max(...scores.map((entry) => entry.points));
        const roundMeta = roundById.get(roundId) ?? { id: roundId, n: roundIds.indexOf(roundId) + 1 };
        const roundWinners = scores.filter((entry) => entry.points === highestScore);
        roundWinners.forEach((winner) => {
          wins.set(winner.code, wins.get(winner.code) + 1);
        });

        roundWinners.forEach((winner) => {
          const streak = winStreaks.get(winner.code);
          if (streak.length === 0) streak.startRound = roundMeta;
          streak.length++;
          const candidate = {
            code: winner.code,
            year: season.year,
            length: streak.length,
            startRound: streak.startRound,
            endRound: roundMeta,
          };
          if (!bestWinStreak || candidate.length > bestWinStreak.length) {
            bestWinStreak = { length: candidate.length, leaders: [candidate] };
          } else if (candidate.length === bestWinStreak.length &&
              !bestWinStreak.leaders.some((leader) =>
                leader.code === candidate.code &&
                leader.year === candidate.year &&
                leader.startRound.id === candidate.startRound.id &&
                leader.endRound.id === candidate.endRound.id
              )) {
            bestWinStreak.leaders.push(candidate);
          }
        });
        scores.forEach((score) => {
          if (score.points === highestScore) return;
          winStreaks.set(score.code, { length: 0, startRound: null });
        });

        roundWinners.forEach((winner) => {
          const candidate = {
            code: winner.code,
            year: season.year,
            round: roundMeta,
          };
          if (!bestRound || winner.points > bestRound.points) {
            bestRound = { points: winner.points, leaders: [candidate] };
          } else if (winner.points === bestRound.points &&
              !bestRound.leaders.some((leader) =>
                leader.code === candidate.code &&
                leader.year === candidate.year &&
                leader.round.id === candidate.round.id
              )) {
            bestRound.leaders.push(candidate);
          }
        });
      });

      season.standings.forEach((standing) => {
        if (calculatedPoints.has(standing.code)) {
          standing.points = calculatedPoints.get(standing.code);
        }
        standing.wins = wins.get(standing.code) ?? null;
      });
      season.standings.sort((a, b) => b.points - a.points || a.rank - b.rank);
      season.standings.forEach((standing, index) => {
        standing.rank = index + 1;
      });
      season.prices = prices;
      season.finalRosters = Object.fromEntries(teams);
    }

    const careerByCode = new Map();
    let biggestGap = null;
    let pointsRecord = null;

    for (const season of seasons) {
      for (const standing of season.standings ?? []) {
        if (!Number.isFinite(standing.points)) continue;
        let career = careerByCode.get(standing.code);
        if (!career) {
          career = {
            code: standing.code,
            points: 0,
            seasonsPlayed: 0,
            titles: 0,
            positions: [],
            podiums: 0,
            firstYear: season.year,
          };
          careerByCode.set(standing.code, career);
        }
        career.points += standing.points;
        career.seasonsPlayed++;
        if (Number.isFinite(standing.rank)) {
          career.positions.push(standing.rank);
        }
        career.firstYear = Math.min(career.firstYear, season.year);
        if (standing.rank === 1) career.titles++;
        if (standing.rank >= 1 && standing.rank <= 3) career.podiums++;

        if (!pointsRecord ||
            standing.points > pointsRecord.points ||
            (standing.points === pointsRecord.points && season.year > pointsRecord.year)) {
          pointsRecord = {
            year: season.year,
            code: standing.code,
            points: standing.points,
          };
        }
      }

      const ranked = [...(season.standings ?? [])]
        .filter((standing) =>
          Number.isFinite(standing.rank) && Number.isFinite(standing.points)
        )
        .sort((a, b) => a.rank - b.rank);
      if (ranked.length < 2) continue;

      const [leader, runnerUp] = ranked;
      const points = leader.points - runnerUp.points;
      if (!biggestGap || points > biggestGap.points) {
        biggestGap = {
          year: season.year,
          points,
          leader: {
            code: leader.code,
            rank: leader.rank,
            points: leader.points,
          },
          runnerUp: {
            code: runnerUp.code,
            rank: runnerUp.rank,
            points: runnerUp.points,
          },
        };
      }
    }

    const allTime = [...careerByCode.values()].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return a.code.localeCompare(b.code);
    }).map((career) => {
      const average = career.positions.length
        ? career.positions.reduce((sum, rank) => sum + rank, 0) /
            career.positions.length
        : 0;
      return {
        code: career.code,
        points: career.points,
        averagePoints: Math.round((career.points / career.seasonsPlayed) * 100) / 100,
        titles: career.titles,
        gap: 0,
        averagePosition: Math.round(average * 100) / 100,
        podiums: career.podiums,
        firstYear: career.firstYear,
      };
    });

    const leaderPoints = allTime[0]?.points ?? 0;
    for (const player of allTime) {
      player.gap = player.points === leaderPoints
        ? 0
        : leaderPoints - player.points;
    }

    const titleStreaks = new Map();
    for (const player of careerByCode.values()) {
      titleStreaks.set(player.code, { length: 0, startYear: null, endYear: null });
    }
    let longestStreak = null;

    for (const season of [...seasons].sort((a, b) => a.year - b.year)) {
      const champion = season.standings.find((standing) => standing.rank === 1);
      for (const code of titleStreaks.keys()) {
        const streak = titleStreaks.get(code);
        if (champion?.code !== code) {
            streak.length = 0;
            streak.startYear = null;
            streak.endYear = null;
            continue;
        }
        if (streak.length === 0) {
            streak.length = 1;
            streak.startYear = season.year;
        } else if (streak.endYear === season.year - 1) {
            streak.length++;
        } else {
            streak.length = 1;
            streak.startYear = season.year;
        }
        streak.endYear = season.year;

        const career = careerByCode.get(code);
        const candidate = {
            code,
            startYear: streak.startYear,
            endYear: streak.endYear,
            length: streak.length,
        };
        if (!longestStreak ||
              candidate.length > longestStreak.length ||
              (candidate.length === longestStreak.length &&
                candidate.startYear < longestStreak.startYear)) {
            longestStreak = candidate;
        }
      }
    }

    const podiumStreaks = new Map();
    let longestPodiumStreak = null;
    for (const season of [...seasons].sort((a, b) => a.year - b.year)) {
      for (const standing of season.standings) {
        const isPodium = Number.isFinite(standing.rank) &&
          standing.rank >= 1 && standing.rank <= 3;
        if (!isPodium) {
          const streak = podiumStreaks.get(standing.code);
          if (streak) {
            streak.length = 0;
            streak.startYear = null;
            streak.endYear = null;
          }
          continue;
        }

        let streak = podiumStreaks.get(standing.code);
        if (!streak) {
          streak = { length: 0, startYear: null, endYear: null };
          podiumStreaks.set(standing.code, streak);
        }
        if (streak.length === 0 || streak.endYear !== season.year - 1) {
          streak.length = 1;
          streak.startYear = season.year;
        } else {
          streak.length++;
        }
        streak.endYear = season.year;

        const leader = {
          code: standing.code,
          startYear: streak.startYear,
          endYear: streak.endYear,
        };
        if (!longestPodiumStreak ||
            streak.length > longestPodiumStreak.length) {
          longestPodiumStreak = { length: streak.length, leaders: [leader] };
        } else if (streak.length === longestPodiumStreak.length &&
            !longestPodiumStreak.leaders.some((entry) =>
              entry.code === leader.code &&
              entry.startYear === leader.startYear &&
              entry.endYear === leader.endYear
            )) {
          longestPodiumStreak.leaders.push(leader);
        }
      }
    }

    let singleSeasonRaceWins = null;
    for (const season of seasons) {
      for (const standing of season.standings) {
        if (!Number.isFinite(standing.wins)) continue;
        const leader = { code: standing.code, year: season.year };
        if (!singleSeasonRaceWins || standing.wins > singleSeasonRaceWins.wins) {
          singleSeasonRaceWins = { wins: standing.wins, leaders: [leader] };
        } else if (standing.wins === singleSeasonRaceWins.wins) {
          singleSeasonRaceWins.leaders.push(leader);
        }
      }
    }

    return {
      seasons,
      allTime,
      biggestGap,
      pointsRecord,
      longestStreak,
      longestPodiumStreak,
      singleSeasonRaceWins,
      bestWinStreak,
      bestRound,
    };
  },
};
