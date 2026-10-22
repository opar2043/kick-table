const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateStandings } = require('../utils/standings');

test('Standings - calculates Win, Draw, Loss and Points properly', () => {
  const teams = [
    { _id: '1', name: 'Arsenal' },
    { _id: '2', name: 'Chelsea' },
    { _id: '3', name: 'Liverpool' }
  ];

  const fixtures = [
    // Arsenal 2 - 1 Chelsea (Arsenal +3, Chelsea +0)
    { homeTeam: '1', awayTeam: '2', round: 1, homeScore: 2, awayScore: 1 },
    // Chelsea 1 - 1 Liverpool (Chelsea +1, Liverpool +1)
    { homeTeam: '2', awayTeam: '3', round: 2, homeScore: 1, awayScore: 1 },
    // Liverpool 0 - 3 Arsenal (Arsenal +3, Liverpool +0)
    { homeTeam: '3', awayTeam: '1', round: 3, homeScore: 0, awayScore: 3 }
  ];

  const result = calculateStandings(teams, fixtures);

  assert.equal(result.totalFixtures, 3);
  assert.equal(result.playedFixtures, 3);
  assert.equal(result.isComplete, true);
  assert.equal(result.topStatus, 'Champion');
  assert.equal(result.topTeam.name, 'Arsenal');

  const arsenal = result.table.find(r => r.name === 'Arsenal');
  assert.equal(arsenal.pos, 1);
  assert.equal(arsenal.p, 2);
  assert.equal(arsenal.w, 2);
  assert.equal(arsenal.d, 0);
  assert.equal(arsenal.l, 0);
  assert.equal(arsenal.gf, 5);
  assert.equal(arsenal.ga, 1);
  assert.equal(arsenal.gd, 4);
  assert.equal(arsenal.pts, 6);
  assert.deepEqual(arsenal.form, ['W', 'W']);

  const chelsea = result.table.find(r => r.name === 'Chelsea');
  assert.equal(chelsea.p, 2);
  assert.equal(chelsea.w, 0);
  assert.equal(chelsea.d, 1);
  assert.equal(chelsea.l, 1);
  assert.equal(chelsea.pts, 1);
  assert.deepEqual(chelsea.form, ['L', 'D']);
});

test('Standings - tie-breakers: GD -> GF -> Alphabetical', () => {
  const teams = [
    { _id: '1', name: 'Zeta FC' },
    { _id: '2', name: 'Alpha FC' }
  ];

  // Identical points, identical GD, identical GF: Alphabetical resolves Alpha FC first
  const fixtures = [
    { homeTeam: '1', awayTeam: '2', round: 1, homeScore: 1, awayScore: 1 }
  ];

  const result = calculateStandings(teams, fixtures);
  assert.equal(result.table[0].name, 'Alpha FC');
  assert.equal(result.table[1].name, 'Zeta FC');

  // Next: Same points, but different GD
  const teams2 = [
    { _id: '1', name: 'Team A' },
    { _id: '2', name: 'Team B' },
    { _id: '3', name: 'Team C' }
  ];
  const fixtures2 = [
    // Team A beats Team C 4 - 0 (A: 3 pts, +4 GD)
    { homeTeam: '1', awayTeam: '3', round: 1, homeScore: 4, awayScore: 0 },
    // Team B beats Team C 1 - 0 (B: 3 pts, +1 GD)
    { homeTeam: '2', awayTeam: '3', round: 2, homeScore: 1, awayScore: 0 }
  ];
  const result2 = calculateStandings(teams2, fixtures2);
  assert.equal(result2.table[0].name, 'Team A');
  assert.equal(result2.table[1].name, 'Team B');

  // Next: Same points and GD, but different GF
  const teams3 = [
    { _id: '1', name: 'Team LowGF' },
    { _id: '2', name: 'Team HighGF' },
    { _id: '3', name: 'Opponent' }
  ];
  const fixtures3 = [
    // LowGF wins 2 - 1 (pts: 3, gd: +1, gf: 2)
    { homeTeam: '1', awayTeam: '3', round: 1, homeScore: 2, awayScore: 1 },
    // HighGF wins 3 - 2 (pts: 3, gd: +1, gf: 3)
    { homeTeam: '2', awayTeam: '3', round: 2, homeScore: 3, awayScore: 2 }
  ];
  const result3 = calculateStandings(teams3, fixtures3);
  assert.equal(result3.table[0].name, 'Team HighGF');
  assert.equal(result3.table[1].name, 'Team LowGF');
});

test('Standings - form capped at last 5 matches in order', () => {
  const teams = [
    { _id: '1', name: 'Team 1' },
    { _id: '2', name: 'Team 2' }
  ];

  const fixtures = [
    { homeTeam: '1', awayTeam: '2', round: 1, homeScore: 1, awayScore: 0 }, // W
    { homeTeam: '1', awayTeam: '2', round: 2, homeScore: 0, awayScore: 1 }, // L
    { homeTeam: '1', awayTeam: '2', round: 3, homeScore: 2, awayScore: 2 }, // D
    { homeTeam: '1', awayTeam: '2', round: 4, homeScore: 3, awayScore: 0 }, // W
    { homeTeam: '1', awayTeam: '2', round: 5, homeScore: 0, awayScore: 2 }, // L
    { homeTeam: '1', awayTeam: '2', round: 6, homeScore: 4, awayScore: 1 }  // W
  ];

  const result = calculateStandings(teams, fixtures);
  const t1 = result.table.find(r => r.name === 'Team 1');
  // First match W drops off, last 5: L, D, W, L, W
  assert.deepEqual(t1.form, ['L', 'D', 'W', 'L', 'W']);
});

test('Standings - distinguishes Leader vs Champion with unplayed fixtures', () => {
  const teams = [
    { _id: '1', name: 'Real Madrid' },
    { _id: '2', name: 'Barcelona' }
  ];

  const fixtures = [
    { homeTeam: '1', awayTeam: '2', round: 1, homeScore: 2, awayScore: 0 },
    { homeTeam: '2', awayTeam: '1', round: 2, homeScore: null, awayScore: null }
  ];

  const result = calculateStandings(teams, fixtures);
  assert.equal(result.isComplete, false);
  assert.equal(result.topStatus, 'Leader');
  assert.equal(result.playedFixtures, 1);
  assert.equal(result.totalFixtures, 2);
  assert.equal(result.topTeam.name, 'Real Madrid');
});
