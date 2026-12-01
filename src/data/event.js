// ============================================================================
//  NEXORA 1.0 — the ONE file to edit.
//  Every name, date, venue, fee, prize, rule and contact on the site comes
//  from here. Values marked TODO are placeholders: replace before going live.
// ============================================================================

export const fest = {
  name: 'NEXORA',
  version: '1.0',                       // shown next to the name everywhere (NEXORA 1.0)
  year: '2027',
  edition: 'Sunset Edition',            // script accent under the title
  organiser: 'RAIoT Club',               // TODO: your club / department name
  organiserShort: 'RAIoT',               // big name on the hero's "Organised by" frame
  organiserLogo: '/raiot-logo.png',      // file in /public
  college: 'Your University Name',       // TODO
  tagline: 'Two days. Four missions. One city of gamers and builders.',
  // ISO times with timezone so the countdown is correct everywhere
  startsAt: '2027-02-19T09:00:00+05:30', // TODO
  endsAt: '2027-02-20T20:00:00+05:30',   // TODO
  dateLabel: '19 – 20 FEB 2027',
  registrationClosesAt: '2027-02-15T23:59:00+05:30', // TODO
  prizePoolLabel: '₹2,00,000',
  about: [
    'NEXORA 1.0 is the university\'s two-day fest where esports squads and hardware hackers share one map.',
    'Pick a mission, build your crew, and play it out on campus. Cash prizes, certificates, and bragging rights for every winner.',
  ],
  heroInfo: [
    { k: 'Dates', v: '19 – 20 FEB 2027' },
    { k: 'Venue', v: 'Main Campus' },
    { k: 'Prize pool', v: '₹2,00,000' },
    { k: 'Missions', v: '4 events' },
  ],
}

// Payment details. Frontend only builds a UPI link and QR from these.
export const payment = {
  vpa: 'yourclub@upi',          // TODO: real UPI ID of the club/treasurer
  payeeName: 'RAIoT Club',      // TODO: name exactly as on the UPI account
  notePrefix: 'TG27',           // added to the UPI note with the registration id
  verifyNote: 'Organisers verify every payment manually within 24 hours. Your pass becomes ACTIVE after verification.',
  helpPhone: '+91 90000 00000', // TODO
}

// category: 'gaming' | 'tech'
// fee is per team (or per player for solo events), in rupees
// wanted = difficulty 1-5 (shown as wanted stars)
export const events = [

  {
    id: 'bgmi', name: 'BGMI', game: 'BGMI Squads', codename: 'Drop Zone', category: 'gaming', wanted: 4,
    teamMin: 4, teamMax: 5, fee: 400, prizes: [16000, 9000, 5000],
    day: 1, time: '10:00 – 17:00', venue: 'lab-block',
    blurb: 'Squads of four drop in, loot up and fight for the last circle across six matches.',
    tagline: 'Drop hot. Loot fast. Last squad standing.',
    format: [{ k: 'Mode', v: 'Squads (TPP)' }, { k: 'Matches', v: '6' }, { k: 'Scoring', v: 'Placement + finishes' }, { k: 'Maps', v: 'Rotating pool' }],
    rules: ['Squad of 4 plus 1 optional substitute.', 'Bring your own phone and earphones. Tablets and emulators are not allowed.', 'Report 30 minutes before your slot with college ID.'],
    contact: { name: 'Event head', phone: '+91 90000 00001' },
    theme: { accent: '#f2a900', bg: '#1b1a14', ink: '#f1ead8', alt: '#5b5a3c', font: 'military' },
  },
  {
    id: 'freefire', name: 'Free Fire', game: 'Free Fire Squads', codename: 'Hot Zone', category: 'gaming', wanted: 3,
    teamMin: 4, teamMax: 5, fee: 300, prizes: [12000, 6000, 3000],
    day: 2, time: '10:00 – 15:00', venue: 'lab-block',
    blurb: 'Fast rounds, faster rotations. Booyah or bust over five clash-squad and battle-royale matches.',
    tagline: 'Ten minutes. One island. Booyah or bust.',
    format: [{ k: 'Mode', v: 'Squads' }, { k: 'Matches', v: '5' }, { k: 'Scoring', v: 'Placement + kills' }, { k: 'Device', v: 'Mobile only' }],
    rules: ['Squad of 4 plus 1 optional substitute.', 'Own device. No emulators.', 'Report 30 minutes before your slot.'],
    contact: { name: 'Event head', phone: '+91 90000 00003' },
    theme: { accent: '#ff7a00', bg: '#1a0f05', ink: '#fff3e0', alt: '#ffcc00', font: 'arcade' },
  },
  {
    id: 'robo-race', name: 'Robo Race', game: 'Robo Race', codename: 'Getaway Driver', category: 'tech', wanted: 3,
    teamMin: 2, teamMax: 4, fee: 300, prizes: [12000, 6000, 3000],
    day: 1, time: '11:00 – 16:00', venue: 'open-ground',
    blurb: 'Wired or wireless bots race a track of ramps, sand and tight turns. Fastest clean lap takes the cash.',
    tagline: 'Build it. Wire it. Outrun everyone.',
    format: [{ k: 'Bot size', v: '30 × 30 × 30 cm' }, { k: 'Weight', v: 'Max 5 kg' }, { k: 'Power', v: 'Up to 12 V' }, { k: 'Attempts', v: '3, best time' }],
    rules: ['Bot max 30 × 30 × 30 cm, max 5 kg.', 'Supply up to 12 V. No IC engines.', 'Touching the bot adds 5 seconds.'],
    contact: { name: 'Event head', phone: '+91 90000 00006' },
    theme: { accent: '#2ee6d6', bg: '#0b1416', ink: '#e6f4f2', alt: '#8a9aa0', font: 'industrial' },
  },
  {
    id: 'plane-race', name: 'Plane Race', game: 'RC Plane Race', codename: 'Sky Heist', category: 'tech', wanted: 4,
    teamMin: 1, teamMax: 3, fee: 400, prizes: [15000, 8000, 4000],
    day: 2, time: '09:00 – 13:00', venue: 'open-ground',
    blurb: 'Fly your RC plane through a gated sky course. Clean laps, sharp turns, safe landing.',
    tagline: 'Wheels up. Through the gates. Stick the landing.',
    format: [{ k: 'Wingspan', v: 'Max 1.2 m' }, { k: 'Course', v: '6 air gates' }, { k: 'Laps', v: '3' }, { k: 'Landing', v: 'Scored' }],
    rules: ['Electric RC planes only.', 'Wingspan up to 1.2 m.', 'Pilot must stay in the pilot box.', 'Unsafe flying ends the run.'],
    contact: { name: 'Event head', phone: '+91 90000 00007' },
    theme: { accent: '#4fb3ff', bg: '#07131f', ink: '#eaf6ff', alt: '#ffffff', font: 'aviation' },
  },
]

// Venues. x,y are positions (0-100) on the stylised campus minimap.
export const venues = {
  'esports-arena':   { name: 'Esports Arena',   where: 'Auditorium, Block A', x: 30, y: 34 },
  'lab-block':       { name: 'Lab Block',       where: 'Computer Labs 1-4, Block C', x: 64, y: 26 },
  'innovation-hall': { name: 'Innovation Hall', where: 'Seminar Hall, Block B', x: 70, y: 62 },
  'open-ground':     { name: 'Open Ground',     where: 'Behind Main Gate', x: 26, y: 72 },
  'help-desk':       { name: 'Help Desk',       where: 'Main Gate Reception', x: 48, y: 86 },
}

export const location = {
  name: 'Main Campus',                                  // TODO
  address: 'Your University, Campus Road, City, State 000000', // TODO
  mapsUrl: 'https://maps.google.com/?q=Your+University', // TODO: paste your Google Maps share link
  howToReach: [
    { by: 'Metro', text: 'Nearest station is 10 minutes walk. Shuttle every 20 minutes on event days.' },
    { by: 'Bus', text: 'City buses stop at the main gate.' },
    { by: 'Car', text: 'Visitor parking at Gate 2. Carry your pass.' },
  ],
}

export const schedule = [
  {
    day: 1, date: 'Fri, 19 Feb',
    items: [
      { time: '08:30', title: 'Check-in opens', venue: 'help-desk' },
      { time: '10:00', title: 'BGMI: matches 1 to 6', venue: 'lab-block', event: 'bgmi' },
      { time: '11:00', title: 'Robo Race heats', venue: 'open-ground', event: 'robo-race' },
    ],
  },
  {
    day: 2, date: 'Sat, 20 Feb',
    items: [
      { time: '09:00', title: 'RC Plane Race', venue: 'open-ground', event: 'plane-race' },
      { time: '10:00', title: 'Free Fire: matches 1 to 5', venue: 'lab-block', event: 'freefire' },
      { time: '19:00', title: 'Payout ceremony', venue: 'esports-arena' },
    ],
  },
]

export const faqs = [
  { q: 'Who can take part?', a: 'Any student with a valid college ID. Teams can mix colleges unless an event says otherwise.' },
  { q: 'How do I pay?', a: 'After registering you get a UPI QR for the exact amount. Pay from any UPI app, then enter the 12-digit UTR and upload a screenshot.' },
  { q: 'When is my registration confirmed?', a: 'Organisers verify payments within 24 hours. Your pass shows ACTIVE once verified.' },
  { q: 'Can I join more than one event?', a: 'Yes, as long as the timings do not clash. Check the schedule before you pick.' },
  { q: 'Is there a refund?', a: 'Fees are non-refundable, except if an event is cancelled by the organisers.' },
  { q: 'Do I need to bring anything?', a: 'College ID and your pass QR. Each event lists the gear you need.' },
]

export const contacts = [
  { title: 'The Boss', role: 'Fest coordinator', name: 'Name Surname', phone: '+91 90000 00010' },     // TODO
  { title: 'Gaming Lieutenant', role: 'Gaming lead', name: 'Name Surname', phone: '+91 90000 00011' },           // TODO
  { title: 'Tech Lieutenant', role: 'Tech events lead', name: 'Name Surname', phone: '+91 90000 00012' },      // TODO
]

export const socials = [
  { label: 'Instagram', url: 'https://instagram.com/' }, // TODO
  { label: 'Discord', url: 'https://discord.gg/' },      // TODO
  { label: 'Email', url: 'mailto:fest@example.edu' },    // TODO
]

export const sponsors = ['Title Sponsor', 'Gaming Partner', 'Hardware Partner', 'Food Partner', 'Media Partner'] // TODO

// helpers
export const getEvent = (id) => events.find((e) => e.id === id)
export const prizeTotal = (e) => e.prizes.reduce((a, b) => a + b, 0)
export const inr = (n) => '₹' + n.toLocaleString('en-IN')
export const teamLabel = (e) => (e.teamMax === 1 ? 'Solo' : e.teamMin === e.teamMax ? `${e.teamMin} players` : `${e.teamMin}–${e.teamMax} players`)
export const totalPrizePool = events.reduce((s, e) => s + prizeTotal(e), 0)
