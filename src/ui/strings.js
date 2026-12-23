// Every text the player can read. German: decimal comma, protected space before % and units.
import { compact, decimal } from './format.js';

export const T = {
  title: 'BattleWorld', tagline: 'Vom Teilchen zur Sonne',
  loading: 'Welt wird geladen', loadingDone: 'Bereit',
  start: 'Start', entity: 'Entität', endergy: 'Endergy', matter: 'Materie', options: 'Optionen', back: 'Zurück', again: 'Nochmal', menu: 'Hauptmenü',
  tier: (n) => `Tier ${n}`, boss: (name) => `BOSS: ${name}`, level: (n) => `Lv. ${n}`, levelGain: (n) => `+${n} Lv.`, bossTag: 'BOSS',
  band: ['Mikrokosmos', 'Lebenswelt', 'Weltraum'], path: { sea: 'Meer', land: 'Land' },
  enrage: (f) => `Zorn ×${f}`, holding: (s) => `Halten ${s} s`,
  foeStats: (hp, dmg) => `HP ${compact(hp)}  DMG ${compact(dmg)}`, freeze: 'Frost', hold: 'Halten', dash: 'DASH',
  freezeHint: 'Frost: friert alle Gegner außer Bossen 5 s ein (Q)', holdHint: 'Halten: stoppt Tier-Balken und Zorn für 20 s (E)', dashHint: 'Dash (Leertaste)',
  pauseHint: 'Pause (Esc)', foesHint: 'Gegnerliste ein- oder ausblenden', emptySlot: 'Freier Attacken-Platz', slots: 'Attacken',
  orbs: 'Große Boni', orbHave: 'eingesammelt', orbMissing: 'fehlt noch', playerHp: 'Lebenspunkte', tierProgress: 'Tier-Fortschritt', xpProgress: 'Erfahrung bis zum nächsten Level',
  // choice
  grow: 'Du wächst!', chest: 'Truhe geöffnet!', choose: 'Wähle einen Bonus', reroll: (n) => `Neu würfeln (${n})`, fusion: 'Fusion', from: 'aus', now: 'aktuell',
  leadsTo: (name) => `Ermöglicht Fusion ${name}`, needsOrb: (orb) => `großer Bonus ${orb} fehlt`,
  rarity: { normal: 'Normal', uncommon: 'Ungewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär' },
  // start attack
  pickAttack: 'Wähle deine erste Attacke', lockedBoss: (tier) => `Besiege den Boss von Tier ${tier}`,
  // pause and results
  paused: 'Pause', resume: 'Weiter', abandon: 'Run beenden', abandonSure: 'Wirklich beenden?', yourAttacks: 'Deine Attacken',
  over: 'Zerfallen', victory: 'Sieg!', overText: 'Was du gesammelt hast, bleibt dir.', victoryText: 'Du hast die Sonne bezwungen.',
  result: { tier: 'Tier', time: 'Zeit', kills: 'Kills', level: 'Level', matter: 'Materie', endergy: 'Endergy' }, foundGear: 'Neue Ausrüstung', noGear: 'Keine neue Ausrüstung gefunden',
  // entity
  slot: { matrix: 'Matrix', core: 'Kern', heart: 'Herz', element: 'Element' }, elements: (n) => `Elemente (${n}/8)`, perLevel: 'pro Level', empty: 'Leer', worn: 'Angelegt',
  chooseGear: (slot) => `${slot} wählen`, takeOff: 'Ablegen', noItems: 'Noch nichts gefunden', dropsFrom: (name, tier) => `Fundort: ${name}, Tier ${tier}`,
  // shops
  owned: (l, max) => `${l}/${max}`, soldOut: 'Voll', buyFor: (price, unit) => `Kaufen für ${price} ${unit}`,
  endergyIntro: 'Endergy gibt es für Bosse und doppelte Funde.', matterIntro: 'Jede Stufe erhöht den Hauptwert um 2 %.',
  repeatTitle: 'Endlos-Verbesserungen', next: 'danach',
  // options
  reduceFx: 'Effekte reduzieren', reduceFxHint: 'Weniger Partikel, ruhigere Übergänge', quality: 'Grafikqualität', qualities: { low: 'Niedrig', medium: 'Mittel', high: 'Hoch' },
  volume: 'Lautstärke', muted: 'Ton aus', reset: 'Fortschritt löschen', resetSure: 'Alles unwiderruflich löschen?', resetDone: 'Fortschritt gelöscht',
  credits: 'Schrift: Open Sans, SIL Open Font License 1.1',
  // notices
  records: (tier, level) => `Bestes Ergebnis: Tier ${tier}, Level ${level}`,
  saveOff: 'Dieser Browser erlaubt kein Speichern. Dein Fortschritt gilt nur bis zum Schließen.', saveRecovered: 'Der Spielstand war beschädigt und wurde neu angelegt. Eine Kopie bleibt gesichert.',
  newGear: (name) => `Neu: ${name}`, duplicate: (name) => `${name} doppelt: +1 Endergy`, dashUnlocked: 'Dash freigeschaltet', attackUnlocked: (name) => `Neue Attacke: ${name}`,
  magnet: 'Magnet!',
};

export const STAT = { atk: 'ATK', hp: 'HP', def: 'DEF', lck: 'LCK', dmg: 'Schaden', atkSpeed: 'Angriffstempo', size: 'Größe', crit: 'Kritische Treffer', critDmg: 'Kritischer Schaden',
  resilience: 'Widerstand', life: 'Leben', xp: 'Erfahrung', moveSpeed: 'Lauftempo', projectiles: 'Projektile', leech: 'Lebensraub', matter: 'Materie', endergy: 'Endergy', loot: 'Fundchance' };
/** 'Schaden +12,5 %', '+1 Projektil', '+2 Projektile' */
export const bonus = (stat, value) => (stat === 'projectiles' ? `+${decimal(value)} ${value === 1 ? 'Projektil' : 'Projektile'}` : `${STAT[stat]} +${decimal(value)}\u00a0%`);
export const STAT_SHORT = { atkSpeed: 'TEMPO', crit: 'KRIT', critDmg: 'K.DMG', dmg: 'DMG', resilience: 'WID', life: 'LEBEN', leech: 'RAUB', moveSpeed: 'LAUF', projectiles: 'PROJ', size: 'GRÖSSE', xp: 'XP' };
export const STAT_CARD = { atkSpeed: 'Attacken laden schneller nach', size: 'Reichweite und Geschosse wachsen', dmg: 'Mehr Schaden mit jedem Treffer', crit: 'Höhere Chance auf kritische Treffer',
  critDmg: 'Kritische Treffer wirken stärker', resilience: 'Du nimmst weniger Schaden', life: 'Mehr maximale Lebenspunkte', xp: 'Mehr Erfahrung pro Kill', moveSpeed: 'Du bewegst dich schneller',
  projectiles: 'Ein Geschoss mehr pro Schuss' };

export const ATTACK = {
  Projectile: ['Projektil', 'Schießt auf den nächsten Gegner'], Aura: ['Aura', 'Schadet allem in deiner Nähe'], Clone: ['Klon', 'Quader, der von Bildrändern abprallt'],
  Bounce: ['Querschläger', 'Kugel springt von Gegner zu Gegner'], Orbit: ['Orbit', 'Sechs Kugeln kreisen um dich'], Breath: ['Odem', 'Kegel in Laufrichtung'],
  Tentacle: ['Tentakel', 'Zwei Arme schwingen zur Seite'], Tail: ['Schweif', 'Kegel hinter dir'], Wings: ['Schwingen', 'Kegel links und rechts'],
  'Rapid Fire': ['Schnellfeuer', 'Dauerfeuer auf nahe Gegner'], Pulse: ['Puls', 'Druckwelle stößt Gegner zurück'], Ring: ['Ring', 'Schadet allem auf der Ringlinie'],
  'Sharp Shot': ['Nadelschuss', 'Weite Nadel, durchschlägt drei Gegner'], Fleet: ['Staffel', 'Drei Gleiter kreuzen das Bild'], Ray: ['Strahlen', 'Vier schräge Kegel drehen sich'],
  Bastion: ['Bastion', 'Geschlossener Rundum-Kegel'], 'Armed Nef': ['Kanonenstaffel', 'Gleiter mit abprallenden Schüssen'], Radiation: ['Strahlung', 'Pulsierender Ring mit Strahlenkegeln'],
  'Barrage Fire': ['Sperrfeuer', 'Dauerfeuer aus Nadeln'], Repulsion: ['Abstoßung', 'Tentakel stoßen Gegner weit weg'], 'Impact Salvo': ['Einschlagsalve', 'Nadeln mit Druckwelle beim Einschlag'],
  Burst: ['Sternensalve', 'Kreisende Kugeln feuern nach außen'], Citadel: ['Zitadelle', 'Bastion mit Aura und Schildplatten'], 'Stasis Field': ['Stasisfeld', 'Ring bremst Gegner um die Hälfte'],
  Sentinel: ['Wächter', 'Gleiter umkreisen dich und feuern'], Bar: ['Balken', 'Rotierender Leuchtbalken'], Cross: ['Kreuz', 'Zwei gekreuzte Balken'], Cardinal: ['Windrose', 'Kreuz mit vier Strahlenkegeln'],
  Laser: ['Laser', 'Gebündelter Strahl verfolgt das Ziel'], Knock: ['Prellstoß', 'Springende Kugel mit Rückstoß'], Volley: ['Fächersalve', 'Fünf durchschlagende Geschosse'],
  Helios: ['Helios', 'Vier breite rotierende Kegel'], Irradiation: ['Verstrahlung', 'Strahlung über die ganze Fläche'],
};

export const ENEMY = {
  enemy_quark: 'Quark', enemy_gluon: 'Gluon', enemy_neutrino: 'Neutrino', enemy_proton: 'Proton', enemy_neutron: 'Neutron', enemy_helium_nucleus: 'Heliumkern', boss_alpha_particle: 'Alphateilchen',
  enemy_hydrogen: 'Wasserstoff', enemy_deuterium: 'Deuterium', enemy_helium: 'Helium', enemy_lithium: 'Lithium', enemy_carbon: 'Kohlenstoff', enemy_nitrogen: 'Stickstoff', enemy_oxygen: 'Sauerstoff', enemy_iron: 'Eisen',
  enemy_water_molecule: 'Wassermolekül', enemy_co2: 'CO2', enemy_ammonia: 'Ammoniak', enemy_ozone: 'Ozon', enemy_glucose: 'Glukose', enemy_protein: 'Protein', enemy_amino_acid: 'Aminosäure', boss_dna: 'DNA',
  enemy_ribosome: 'Ribosom', enemy_virus: 'Virus', enemy_mitochondria: 'Mitochondrium', enemy_bacterium: 'Bakterium', enemy_red_blood_cell: 'Blutkörperchen', enemy_cell: 'Zelle', boss_tardigrade: 'Bärtierchen',
  enemy_aphid: 'Blattlaus', enemy_ant: 'Ameise', enemy_ladybug: 'Marienkäfer', enemy_tadpole: 'Kaulquappe', enemy_fry: 'Jungfisch', enemy_guppy: 'Guppy', enemy_goldfish: 'Goldfisch',
  enemy_mouse: 'Maus', enemy_rat: 'Ratte', enemy_coral_snake: 'Korallenotter', enemy_clownfish: 'Clownfisch', enemy_barracuda: 'Barrakuda', enemy_moray_eel: 'Muräne', enemy_swordfish: 'Schwertfisch',
  enemy_drone: 'Drohne', enemy_soldier: 'Soldat', enemy_officer: 'Offizier', boss_command_tank: 'Kommandopanzer', enemy_submarine_drone: 'Tauchdrohne', enemy_autonomous_torpedo: 'Lenktorpedo',
  enemy_assault_dinghy: 'Sturmboot', boss_command_corvette: 'Kommandokorvette', enemy_soldier_battalion: 'Bataillon', enemy_light_tank: 'Spähpanzer', enemy_jet_fighter: 'Kampfjet',
  enemy_patrol_ships: 'Patrouillenboote', enemy_corvette: 'Korvette', enemy_submarine: 'U-Boot', enemy_light_tank_squadron: 'Spähpanzer-Trupp', enemy_heavy_tank: 'Kampfpanzer',
  enemy_fighter_squadron: 'Jet-Staffel', enemy_stealth_bomber: 'Tarnkappenbomber', enemy_frigates: 'Fregatten', enemy_destroyer: 'Zerstörer', enemy_flagship: 'Flaggschiff',
  enemy_fighter_armada: 'Jet-Armada', enemy_heavy_tank_squadron: 'Kampfpanzer-Trupp', boss_walker_colossus: 'Schreitkoloss', enemy_hunter_armada: 'Jäger-Armada', enemy_destroyer_fleet: 'Zerstörerflotte',
  enemy_armored_battleship: 'Schlachtschiff', boss_aircraft_carrier: 'Flugzeugträger', enemy_debris: 'Weltraumschrott', enemy_star_fighter: 'Sternjäger', enemy_defense_satellite: 'Abwehrsatellit',
  enemy_orbital_station: 'Orbitalstation', enemy_star_fighter_squadron: 'Sternjäger-Staffel', enemy_void_cruiser: 'Leerenkreuzer', enemy_void_battleship: 'Leerenschlachtschiff', boss_moon: 'Mond',
  enemy_void_fleet: 'Leerenflotte', enemy_fortress_ship: 'Festungsschiff', enemy_void_armada: 'Leerenarmada', enemy_debris_field: 'Trümmerfeld', enemy_fortress_fleet: 'Festungsflotte', boss_earth: 'Erde',
  enemy_asteroid_field: 'Asteroidenfeld', enemy_void_procession: 'Leerenprozession', boss_jupiter: 'Jupiter', enemy_void_dominion: 'Leerendominion', enemy_war_moon: 'Kriegsmond', boss_sun: 'Sonne',
};

// Items are named after their source; these have their own name.
const ITEM = { matrix_basic: 'Grundmatrix', element_alpha_particle: 'Positron', element_amino_acid: 'Peptid' };
export const itemName = (it) => ITEM[it.id] ?? (it.slot === 'matrix' ? `${ENEMY[it.source]}-Matrix` : ENEMY[it.source]);

export const ENDERGY_TEXT = {
  secondChance: ['Zweite Chance', 'Einmal pro Run mit 30 % Leben zurück'], reroll: ['Neu würfeln', '+1 Kartenwurf pro Run'], projectile: ['Projektil', '+1 Projektil'],
  hold: ['Halten', 'Stoppt Tier-Balken und Zorn, einmal pro Run'], freeze: ['Frost', 'Friert Gegner 5 s ein, einmal pro Run'], choice: ['Kartenwahl', '+1 Karte bei jedem Aufstieg'],
  matter: ['Materie', '+1 % Materie'], xp: ['Erfahrung', '+1 % Erfahrung'], moveSpeed: ['Lauftempo', '+1 % Lauftempo'], size: ['Größe', '+1 % Größe'], resilience: ['Widerstand', '+1 % Widerstand'],
  leech: ['Lebensraub', '+1 % Lebensraub'], repeatDmg: ['Schaden', '+5 % Schaden'], repeatCritDmg: ['Kritischer Schaden', '+10 % kritischer Schaden'], repeatLife: ['Leben', '+10 % Leben'],
};
