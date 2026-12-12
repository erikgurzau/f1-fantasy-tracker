<br>
<p align="center">
  <img src="assets/f1ft-no-bg-logo.png" alt="F1FT logo" width="150">
</p>

<h2 align="center">F1 FANTASY TRACKER</h2>

<p align="center">
  A season-aware command center for your F1 Fantasy league.<br>
  Track standings, race weekends, player stats, head-to-head battles and past seasons.
</p>

<p align="center">
  <a href="https://github.com/erikgurzau/f1-fantasy-tracker"><img alt="GitHub stars" src="https://img.shields.io/github/stars/erikgurzau/f1-fantasy-tracker?style=for-the-badge&logo=github&label=STARS&color=58a6ff"></a>
  <a href="https://github.com/erikgurzau/f1-fantasy-tracker/forks"><img alt="GitHub forks" src="https://img.shields.io/github/forks/erikgurzau/f1-fantasy-tracker?style=for-the-badge&logo=github&label=FORKS&color=e3b341"></a>
  <img alt="Repository views" src="https://komarev.com/ghpvc/?username=erikgurzau&repo=f1-fantasy-tracker&style=for-the-badge&color=60b68e&label=VIEWS">
</p>

<p align="center">
  <img src="assets/readme/app-tour.gif" alt="F1FT tour: overview, statistics, head-to-head and history" width="900">
</p>

<p align="center">
  <a href="#the-pit-wall-at-a-glance">FEATURES</a>&nbsp; · &nbsp;
  <a href="#take-a-look-around">SCREENSHOTS</a>&nbsp; · &nbsp;
  <a href="#access-a-championship">CHAMPIONSHIPS</a>&nbsp; · &nbsp;
  <a href="#data-files">DATA / JSON</a>
</p>

<br>

<h2 id="the-pit-wall-at-a-glance">The pit wall, at a glance</h2>

<table align="center">
  <tr>
    <td width="50%" align="center" valign="middle"><img src="assets/readme/icons/grid.png" width="24" height="24" alt=""><br><strong>League overview</strong><br><sub>Standings, race explorer, results and roster prices.</sub></td>
    <td width="50%" align="center" valign="middle"><img src="assets/readme/icons/graph-up.png" width="24" height="24" alt=""><br><strong>Season statistics</strong><br><sub>Driver, constructor and player metrics, records and round breakdowns.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle"><img src="assets/readme/icons/arrows-collapse.png" width="24" height="24" alt=""><br><strong>Head-to-head</strong><br><sub>Compare players across cumulative points, round gaps and positions.</sub></td>
    <td width="50%" align="center" valign="middle"><img src="assets/readme/icons/clock-history.png" width="24" height="24" alt=""><br><strong>Season history</strong><br><sub>Browse archived standings, rosters, transfers and prices.</sub></td>
  </tr>
</table>


<br>

## Take a look around

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>OVERVIEW</strong><br>
      <sub>Standings and race weekend at a glance.</sub><br><br>
      <img src="assets/readme/overview.png" alt="F1FT league overview with champion card, standings and race explorer" width="100%">
    </td>
    <td width="50%" align="center" valign="top">
      <strong>DRIVER STATISTICS</strong><br>
      <sub>Driver detail panel open.</sub><br><br>
      <img src="assets/readme/statistics.png" alt="F1FT driver statistics with the detail panel expanded" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>RACE RESULTS</strong><br>
      <sub>Weekend scores, driver picks and constructor points.</sub><br><br>
      <img src="assets/readme/race-results.png" alt="F1FT race results with player and constructor scores" width="100%">
    </td>
    <td width="50%" align="center" valign="top">
      <strong>HEAD-TO-HEAD CHARTS</strong><br>
      <sub>Cumulative points and round-by-round gaps.</sub><br><br>
      <img src="assets/readme/head-to-head.png" alt="F1FT cumulative-points and points-gap charts" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>SEASON EXPLORER</strong><br>
      <sub>Browse archived champions, seasons and standings.</sub><br><br>
      <img src="assets/readme/history.png" alt="F1FT championship history and season explorer" width="100%">
    </td>
    <td width="50%" align="center" valign="top">
      <strong>ALL TIME POINTS</strong><br>
      <sub>Career table with the first player detail expanded.</sub><br><br>
      <img src="assets/readme/history-all-time.png" alt="F1FT all-time points with the first player row expanded" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>CHAMPIONSHIP WINS</strong><br>
      <sub>Title years expanded for every champion.</sub><br><br>
      <img src="assets/readme/history-championship-wins.png" alt="F1FT championship wins with title years expanded" width="100%">
    </td>
    <td width="50%" align="center" valign="top">
      <strong>CHAMPIONSHIP RECORDS</strong><br>
      <sub>All-time league records and best seasons.</sub><br><br>
      <img src="assets/readme/history-championship-records.png" alt="F1FT championship records" width="100%">
    </td>
  </tr>
</table>

<br>

## Access a championship

F1FT supports multiple leagues (championships). The active league is selected dynamically with the `key` query parameter:

```text
http://<host>/?key=<championship-key>
```

- `<championship-key>` must match a `championships[].key` in `data/registry.json` (for example: `?key=predestinati`).
- **Missing/unknown key:** the app shows `ACCESS DENIED` and asks for a valid `?key=`.
- **Admin picker:** open `/?role=admin` to pick a championship from the loaded registry. Confirming redirects to the normal URL with `?key=<selected>` (the `role` param is removed).
- **Dev note:** `?fake=1` loads `data/points_fake.json` instead of `data/points.json` (useful for local testing).

## Data files

| File | Purpose |
|---|---|
| `data/registry.json` | Current season config: season, calendar, drivers, constructors, transfers, championships. |
| `data/points.json` | Current season results/prices by round. |
| `data/history.json` | Archived seasons (catalogs, rounds, transfers, championship rosters/standings). |
| `data/<year>_points.json` | Archived season points, loaded automatically for each 4-digit year key in `history.json` (a missing file is skipped). |
| `data/points_fake.json` | Optional fake points used only with `?fake=1`. |

## JSON reference

### `data/registry.json`

Main keys:

- `season` - season year (number).
- `drivers` - map by driver code: `{ "name", "init_price", "constructor" }`.
- `constructors` - map by constructor code: `{ "name", "init_price" }`.
- `rounds` - calendar. Each round contains:
  - `id` - round identifier (used as the key in points files, e.g. `"australia"`).
  - `n` - round number.
  - `name`, `cc` (country code), `date`.
  - `fmt` - `"std"` (standard) or `"spr"` (sprint).
  - `sessions` - ISO datetimes with timezone offset:
    - `std`: `fp1`, `fp2`, `fp3`, `q`, `r`
    - `spr`: `fp1`, `sq`, `sr`, `q`, `r`
- `transfers` - global season transfers/events (array), used by roster/price/points logic.
- `championships` - leagues available through `?key=...`.

Championship entry example:

```json
{
  "key": "predestinati",
  "name": "PREDESTINATI",
  "players": [
    {
      "code": "ERI",
      "name": "Kebab Creatine Team",
      "team": {
        "constructors": ["MCL", "FER"],
        "captain": "ANT",
        "drivers": ["BOR", "COL", "PER", "BOT"]
      }
    }
  ]
}
```

Notes:
- `key` is the URL key (`?key=...`), so keep it unique and URL-safe.
- `players[].code` is the player identifier shown in the app.
- `team.captain` is the X2 driver and is separate from `team.drivers`.
- All driver/constructor codes must exist in `drivers` / `constructors`.

### `data/points.json` / `data/<year>_points.json`

Top-level object keyed by round `id`. Each round contains `drivers` and/or `constructors` maps keyed by code:

```json
{
  "australia": {
    "drivers": {
      "VER": { "pts": 50, "exp": 24.1 }
    },
    "constructors": {
      "FER": { "pts": 69, "exp": 59.4 }
    }
  }
}
```

- `pts` - actual points.
- `exp` - expected points (used for accuracy/expected-based metrics).
- `price` - optional price snapshot for that round entry.

### `data/history.json`

Top-level object keyed by season year (`"2026"`, `"2025"`, ...). Each year can contain:

- `type` (optional) - e.g. `"legacy"` (shows the `LEGACY` badge in History).
- `drivers` / `constructors` - season catalogs (name, init price; drivers also include constructor).
- `rounds` - season calendar (same shape as registry rounds).
- `transfers` - season transfers.
- `championships` - archived league rosters/standings for that year.

## Set up a new championship

1. Open `data/registry.json`.
2. Add a new object inside `championships` with a unique `key` and a display `name`.
3. Add players (unique `code` values). For each player set a `team` using valid codes:
   - `captain` - driver code (X2, separate from `drivers`)
   - `drivers` - driver codes
   - `constructors` - constructor codes
4. Start the local server and open the league:

```text
http://localhost:8000/?key=<your-key>
```

To make the season appear correctly in History, also add/update the matching year entry in `data/history.json` (see below).

## Add a season to History (including the current season)

The History view reads `data/history.json` (top-level keys are season years). To add a season (or expose the current season in History):

1. Add a year entry in `data/history.json` (e.g. `"2027"`).
2. Inside that year, add:
   - `drivers` / `constructors` catalogs for that season.
   - `rounds` (same schema as `data/registry.json`; round `id` values must match points files).
   - `transfers` (if any).
   - `championships`: for each league include `key`, `name`, and `players` with `code`, `name`, and `team` (`captain`, `drivers`, `constructors`). `points`/`rank` can be omitted.
3. Points data:
   - **Current season:** points are read from `data/points.json` (and the season config comes from `data/registry.json`).
   - **Archived season:** add `data/<year>_points.json` (e.g. `data/2025_points.json`). It is loaded automatically when the year key exists in `history.json`; a missing file is skipped.

Keep `championship.key` and round `id`s consistent across `registry.json`, `history.json`, and points files.

## Built with

<p>
  <img alt="HTML" src="https://img.shields.io/badge/HTML-structure-e34f26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-styles-1572b6?style=flat-square&logo=css3&logoColor=white">
  <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-vanilla-f7df1e?style=flat-square&logo=javascript&logoColor=111111">
  <img alt="JSON" src="https://img.shields.io/badge/Data-JSON-555555?style=flat-square&logo=json&logoColor=white">
</p>

No build step or package install required. Start the server and open your league.
