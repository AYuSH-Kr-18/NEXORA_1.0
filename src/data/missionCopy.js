// Mission page copy: GTA mission language + each game's own terms (user: "add more gta terminology", "keep game terms too").
// Facts (fees, prizes, team sizes, dates) always come from data/event.js; this file is words only.
// objective: GTA subtitle line; [text, true] parts are highlighted like GTA objective keywords.
// sec: per section { gta: big GTA title, game: the game's own term shown as the kicker }.
// Radio stations are invented names (no real GTA stations).
export const missionCopy = {
  bgmi: {
    status: 'Mission available',
    hero: 'Squads of four. Six matches. Loot fast, rotate early, outlast the circle.',
    objective: [['Get your squad to the '], ['Lab Block', true], ['. Drop in, loot up and be the '], ['last squad standing', true], ['.']],
    radio: 'Drop FM 98.7',
    overview: 'Six matches across rotating maps. Mark your drop, gear up and play the zone. Placement points plus finishes decide the table, and the last squad standing eats first.',
    sec: { briefing: 'Drop zone', format: 'Match format', rules: 'Squad rules', score: 'Prize pool', safehouse: 'Drop zone' },
    words: { crew: 'Squad', buyin: 'Entry' },
    cta: 'Ready to drop',
  },
  freefire: {
    status: 'Mission available',
    hero: 'Ten-minute island. Four-player squads. Booyah or bust.',
    objective: [['Take your squad to the '], ['Lab Block', true], ['. Land hot, rotate fast and chase the '], ['Booyah', true], ['.']],
    radio: 'Hot Zone 101.1',
    overview: 'Five fast matches. Land hot, grab gear and rotate before the safe zone shrinks. Placement plus kills decide who takes the Booyah.',
    sec: { briefing: 'Room', format: 'Match format', rules: 'Squad rules', score: 'Booyah rewards', safehouse: 'Room' },
    words: { crew: 'Squad', buyin: 'Entry' },
    cta: 'Join the room',
  },
  'robo-race': {
    status: 'Mission available',
    hero: 'Bring the bot you built. Three runs, one clean lap, fastest time takes the purse.',
    objective: [['Get your bot to the '], ['Open Ground', true], ['. Clear the ramps and hairpins and set the '], ['fastest clean lap', true], ['.']],
    radio: 'Getaway 94.5',
    overview: 'Wired or wireless bots on a circuit of ramps, sand and hairpins. Three attempts, best clean lap counts, and every touch of the bot costs you five seconds.',
    sec: { briefing: 'Grid', format: 'Bot spec', rules: 'Race rules', score: 'Purse', safehouse: 'Pit wall' },
    words: { crew: 'Pit crew', buyin: 'Entry' },
    cta: 'Take the grid',
  },
  'plane-race': {
    status: 'Mission available',
    hero: 'Six air gates. Three laps. One landing that counts.',
    objective: [['Fly through all '], ['six gates', true], [' over the Open Ground and '], ['stick the landing', true], ['.']],
    radio: 'Sky Heist 107.9',
    overview: 'Electric planes fly a gated sky course. Clean lines through every gate beat raw speed, and the landing is scored. Pilots stay in the pilot box the whole flight.',
    sec: { briefing: 'Runway', format: 'Flight spec', rules: 'Flight rules', score: 'Purse', safehouse: 'Flight brief' },
    words: { crew: 'Crew', buyin: 'Entry' },
    cta: 'Cleared for takeoff',
  },
}

// GTA crime-world titles shared by every mission page
export const GTA = { briefing: 'Mission briefing', format: 'The job', rules: 'Ground rules', score: 'The score', safehouse: 'Safehouse', start: 'Start mission' }
export const RANKS = ['Kingpin', 'Lieutenant', 'Soldier']
