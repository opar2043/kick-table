/**
 * Generate round-robin fixtures using the circle method.
 * Handles odd team counts with a bye (which is excluded from generated fixtures).
 * 
 * @param {Array<{ _id: any, name: string }>} teams 
 * @param {"single" | "double"} mode 
 * @returns {Array<{ round: number, homeTeam: any, awayTeam: any, homeScore: null, awayScore: null }>}
 */
function generateRoundRobin(teams, mode = 'single') {
  if (!teams || teams.length < 2) {
    throw new Error('At least 2 teams are required to generate fixtures');
  }

  // Work with a copy of team IDs
  const teamList = teams.map(t => (t._id ? t._id : t));
  const hasOddTeams = teamList.length % 2 !== 0;
  const list = [...teamList];
  
  if (hasOddTeams) {
    list.push(null); // null represents the BYE
  }

  const numTeams = list.length;
  const numRounds = numTeams - 1;
  const half = numTeams / 2;
  const singleFixtures = [];

  for (let round = 0; round < numRounds; round++) {
    const roundNumber = round + 1;
    for (let i = 0; i < half; i++) {
      let home = list[i];
      let away = list[numTeams - 1 - i];

      // Alternate home/away for the fixed anchor team to ensure balance
      if (i === 0 && round % 2 === 1) {
        const temp = home;
        home = away;
        away = temp;
      }

      // If neither is BYE, add fixture
      if (home !== null && away !== null) {
        singleFixtures.push({
          round: roundNumber,
          homeTeam: home,
          awayTeam: away,
          homeScore: null,
          awayScore: null
        });
      }
    }

    // Rotate elements, keeping list[0] fixed:
    // list[numTeams - 1] moves to list[1], others shift right
    const last = list.pop();
    list.splice(1, 0, last);
  }

  if (mode === 'double') {
    const doubleFixtures = [...singleFixtures];
    for (const fixture of singleFixtures) {
      doubleFixtures.push({
        round: fixture.round + numRounds,
        homeTeam: fixture.awayTeam,
        awayTeam: fixture.homeTeam,
        homeScore: null,
        awayScore: null
      });
    }
    return doubleFixtures;
  }

  return singleFixtures;
}

module.exports = {
  generateRoundRobin
};
