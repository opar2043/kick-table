/**
 * Pure function to calculate standings from teams and fixtures.
 * 
 * Rules:
 * - Win = 3, Draw = 1, Loss = 0
 * - Columns: Pos, Team, P, W, D, L, GF, GA, GD, Pts, Form (last 5)
 * - Sort order: Pts (desc), GD (desc), GF (desc), Team Name (asc, alphabetical)
 * - Leader (unplayed fixtures remain) vs Champion (all fixtures played)
 * 
 * @param {Array<any>} teams 
 * @param {Array<any>} fixtures 
 * @returns {object} Standings result
 */
function calculateStandings(teams = [], fixtures = []) {
  // Normalize team lookup
  const teamMap = {};
  for (const t of teams) {
    const id = (t._id || t.id || t).toString();
    teamMap[id] = {
      id,
      name: t.name || 'Team',
      p: 0,
      w: 0,
      d: 0,
      l: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      rawResults: []
    };
  }

  // Sort fixtures by round and index for consistent form timeline
  const sortedFixtures = [...fixtures].sort((a, b) => (a.round || 0) - (b.round || 0));

  let playedFixtures = 0;
  let totalGoals = 0;

  for (const f of sortedFixtures) {
    const isPlayed = f.homeScore !== null && 
                     f.homeScore !== undefined && 
                     f.awayScore !== null && 
                     f.awayScore !== undefined;

    if (!isPlayed) continue;

    playedFixtures++;
    const homeScore = Number(f.homeScore);
    const awayScore = Number(f.awayScore);
    totalGoals += (homeScore + awayScore);

    const homeId = (f.homeTeam && (f.homeTeam._id || f.homeTeam.id || f.homeTeam)).toString();
    const awayId = (f.awayTeam && (f.awayTeam._id || f.awayTeam.id || f.awayTeam)).toString();

    const home = teamMap[homeId];
    const away = teamMap[awayId];

    if (home) {
      home.p += 1;
      home.gf += homeScore;
      home.ga += awayScore;
    }

    if (away) {
      away.p += 1;
      away.gf += awayScore;
      away.ga += homeScore;
    }

    if (homeScore > awayScore) {
      if (home) {
        home.w += 1;
        home.pts += 3;
        home.rawResults.push('W');
      }
      if (away) {
        away.l += 1;
        away.rawResults.push('L');
      }
    } else if (homeScore < awayScore) {
      if (home) {
        home.l += 1;
        home.rawResults.push('L');
      }
      if (away) {
        away.w += 1;
        away.pts += 3;
        away.rawResults.push('W');
      }
    } else {
      if (home) {
        home.d += 1;
        home.pts += 1;
        home.rawResults.push('D');
      }
      if (away) {
        away.d += 1;
        away.pts += 1;
        away.rawResults.push('D');
      }
    }
  }

  // Convert to array and calculate GD + form
  const table = Object.values(teamMap).map(row => {
    row.gd = row.gf - row.ga;
    // Last 5 results
    row.form = row.rawResults.slice(-5);
    delete row.rawResults;
    return row;
  });

  // Sort by Pts desc, then GD desc, then GF desc, then team name alphabetical
  table.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  // Assign positions
  table.forEach((row, idx) => {
    row.pos = idx + 1;
  });

  const totalFixtures = fixtures.length;
  const isComplete = totalFixtures > 0 && playedFixtures === totalFixtures;
  const topTeam = table.length > 0 ? table[0] : null;
  const topStatus = isComplete ? 'Champion' : 'Leader';

  return {
    table,
    totalFixtures,
    playedFixtures,
    totalGoals,
    isComplete,
    topTeam,
    topStatus
  };
}

module.exports = {
  calculateStandings
};
