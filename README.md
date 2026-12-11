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
  <a href="#run-f1ft-locally">RUN LOCALLY</a>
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

## Run F1FT locally

F1FT is a static web app. Clone the repository, then serve its root with any local HTTP server:

```bash
git clone https://github.com/erikgurzau/f1-fantasy-tracker.git
cd f1-fantasy-tracker
python -m http.server 8000
```

Open the Predestinati league in your browser:

[http://localhost:8000/?key=predestinati](http://localhost:8000/?key=predestinati)

League keys live in `data/registry.json`. Current season points come from `data/points.json`; archived seasons use `data/<year>_points.json`.




## Built with

<p>
  <img alt="HTML" src="https://img.shields.io/badge/HTML-structure-e34f26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-styles-1572b6?style=flat-square&logo=css3&logoColor=white">
  <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-vanilla-f7df1e?style=flat-square&logo=javascript&logoColor=111111">
  <img alt="JSON" src="https://img.shields.io/badge/Data-JSON-555555?style=flat-square&logo=json&logoColor=white">
</p>

No build step or package install required. Start the server and open your league.
