# Asset-Liste v1 (Tier 1–20)

> Generiert mit `python3 tools/docs/build_specs.py`, nicht von Hand ändern. Maschinenlesbar: `docs/spec/assets.json`.

**Gilt für alle Assets:** 1 BU = 1 m. Maß = größte Ausdehnung in der Draufsicht (Toleranz ±10 %). Vorderseite −Y in Blender (= +Z in three.js). Origin auf der Körperachse, tiefster Punkt Z = 0. Transforms angewendet. Höchstens zwei Mesh-Objekte: `body` (opak) und optional `shell` (durchscheinend, eine Farbe); Truhe: `base` und `lid`. Je Objekt ein Material mit Vertex Colors, Normals exportiert, keine Texturen. Dateiname = ID. Tris ist die harte Obergrenze über alle Objekte. Farben nur aus der Palette im GDD, Abschnitt 6.

Ausnahmen beim Pivot: `weapon_bar` Mitte, `proj_*` Körpermitte, `tile_*` Oberkante bei Z ≤ 0.

**Summe: 143 Assets** – blender1/boss: 11, blender1/enemy: 81, blender1/player: 5, blender1/weapon: 10, blender2/environment: 24, blender2/pickup: 12

## Blender-Agent 1: Charakter, Gegner, Bosse, Waffen

| ID | Kategorie | Band | Maß (m) | Max. Tris | Vorgabe |
|---|---|---|---|---|---|
| `enemy_quark` | enemy | A_micro | 0.6 | 300 | Tier 1, swarm |
| `enemy_gluon` | enemy | A_micro | 0.7 | 300 | Tier 1, fast |
| `enemy_neutrino` | enemy | A_micro | 1.0 | 300 | Tier 1, tank |
| `enemy_proton` | enemy | A_micro | 0.6 | 300 | Tier 2, swarm |
| `enemy_neutron` | enemy | A_micro | 0.7 | 300 | Tier 2, fast |
| `enemy_helium_nucleus` | enemy | A_micro | 1.0 | 300 | Tier 2, tank |
| `boss_alpha_particle` | boss | A_micro | 3.4 | 3000 | Boss Tier 2; telegraph-taugliche Vorderseite |
| `enemy_hydrogen` | enemy | A_micro | 0.6 | 300 | Tier 3, swarm |
| `enemy_deuterium` | enemy | A_micro | 0.7 | 300 | Tier 3, fast |
| `enemy_helium` | enemy | A_micro | 0.6 | 300 | Tier 3, swarm |
| `enemy_lithium` | enemy | A_micro | 1.0 | 300 | Tier 3, tank |
| `enemy_carbon` | enemy | A_micro | 0.6 | 300 | Tier 4, swarm |
| `enemy_nitrogen` | enemy | A_micro | 0.7 | 300 | Tier 4, fast |
| `enemy_oxygen` | enemy | A_micro | 0.6 | 300 | Tier 4, swarm |
| `enemy_iron` | enemy | A_micro | 1.0 | 300 | Tier 4, tank |
| `enemy_water_molecule` | enemy | A_micro | 0.6 | 300 | Tier 5, swarm |
| `enemy_co2` | enemy | A_micro | 0.7 | 300 | Tier 5, fast |
| `enemy_ammonia` | enemy | A_micro | 0.6 | 300 | Tier 5, swarm |
| `enemy_ozone` | enemy | A_micro | 1.0 | 300 | Tier 5, tank |
| `enemy_glucose` | enemy | A_micro | 0.6 | 300 | Tier 6, swarm |
| `enemy_protein` | enemy | A_micro | 0.7 | 300 | Tier 6, fast |
| `enemy_amino_acid` | enemy | A_micro | 1.0 | 300 | Tier 6, tank |
| `boss_dna` | boss | A_micro | 3.4 | 3000 | Boss Tier 6; telegraph-taugliche Vorderseite |
| `enemy_ribosome` | enemy | A_micro | 0.6 | 300 | Tier 7, swarm |
| `enemy_virus` | enemy | A_micro | 0.7 | 300 | Tier 7, fast |
| `enemy_mitochondria` | enemy | A_micro | 1.0 | 300 | Tier 7, tank |
| `enemy_bacterium` | enemy | A_micro | 0.6 | 300 | Tier 8, swarm |
| `enemy_red_blood_cell` | enemy | A_micro | 0.7 | 300 | Tier 8, fast |
| `enemy_cell` | enemy | A_micro | 1.0 | 300 | Tier 8, tank |
| `boss_tardigrade` | boss | A_micro | 3.4 | 3000 | Boss Tier 8; telegraph-taugliche Vorderseite |
| `enemy_aphid` | enemy | B_world | 0.6 | 300 | Tier 9, swarm |
| `enemy_ant` | enemy | B_world | 0.7 | 300 | Tier 9, fast |
| `enemy_ladybug` | enemy | B_world | 1.0 | 300 | Tier 9, tank |
| `enemy_tadpole` | enemy | B_world | 0.6 | 300 | Tier 9, swarm |
| `enemy_fry` | enemy | B_world | 0.7 | 300 | Tier 9, fast |
| `enemy_guppy` | enemy | B_world | 0.6 | 300 | Tier 9, swarm |
| `enemy_goldfish` | enemy | B_world | 1.0 | 300 | Tier 9, tank |
| `enemy_mouse` | enemy | B_world | 0.6 | 300 | Tier 10, swarm |
| `enemy_rat` | enemy | B_world | 0.7 | 300 | Tier 10, fast |
| `enemy_coral_snake` | enemy | B_world | 1.0 | 300 | Tier 10, tank |
| `enemy_clownfish` | enemy | B_world | 0.6 | 300 | Tier 10, swarm |
| `enemy_barracuda` | enemy | B_world | 0.7 | 300 | Tier 10, fast |
| `enemy_moray_eel` | enemy | B_world | 0.6 | 300 | Tier 10, swarm |
| `enemy_swordfish` | enemy | B_world | 1.0 | 300 | Tier 10, tank |
| `enemy_drone` | enemy | B_world | 0.6 | 300 | Tier 11, swarm |
| `enemy_soldier` | enemy | B_world | 0.7 | 300 | Tier 11, fast |
| `enemy_officer` | enemy | B_world | 1.0 | 300 | Tier 11, tank |
| `boss_command_tank` | boss | B_world | 3.4 | 3000 | Boss Tier 11; telegraph-taugliche Vorderseite |
| `enemy_submarine_drone` | enemy | B_world | 0.6 | 300 | Tier 11, swarm |
| `enemy_autonomous_torpedo` | enemy | B_world | 0.7 | 300 | Tier 11, fast |
| `enemy_assault_dinghy` | enemy | B_world | 1.0 | 300 | Tier 11, tank |
| `boss_command_corvette` | boss | B_world | 3.4 | 3000 | Boss Tier 11; telegraph-taugliche Vorderseite |
| `enemy_soldier_battalion` | enemy | B_world | 1.2 | 450 | Tier 12, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_light_tank` | enemy | B_world | 0.7 | 300 | Tier 12, fast |
| `enemy_jet_fighter` | enemy | B_world | 1.0 | 300 | Tier 12, tank |
| `enemy_patrol_ships` | enemy | B_world | 1.2 | 450 | Tier 12, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_corvette` | enemy | B_world | 0.6 | 300 | Tier 12, swarm |
| `enemy_submarine` | enemy | B_world | 1.0 | 300 | Tier 12, tank |
| `enemy_light_tank_squadron` | enemy | B_world | 1.2 | 450 | Tier 13, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_heavy_tank` | enemy | B_world | 0.7 | 300 | Tier 13, fast |
| `enemy_fighter_squadron` | enemy | B_world | 1.2 | 450 | Tier 13, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_stealth_bomber` | enemy | B_world | 1.0 | 300 | Tier 13, tank |
| `enemy_frigates` | enemy | B_world | 1.2 | 450 | Tier 13, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_destroyer` | enemy | B_world | 0.7 | 300 | Tier 13, fast |
| `enemy_flagship` | enemy | B_world | 1.0 | 300 | Tier 13, tank |
| `enemy_fighter_armada` | enemy | B_world | 1.2 | 450 | Tier 14, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_heavy_tank_squadron` | enemy | B_world | 1.2 | 450 | Tier 14, tank; Formation aus vereinfachten Einzelmodellen |
| `boss_walker_colossus` | boss | B_world | 3.4 | 3000 | Boss Tier 14; telegraph-taugliche Vorderseite |
| `enemy_hunter_armada` | enemy | B_world | 1.2 | 450 | Tier 14, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_destroyer_fleet` | enemy | B_world | 1.2 | 450 | Tier 14, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_armored_battleship` | enemy | B_world | 1.0 | 300 | Tier 14, tank |
| `boss_aircraft_carrier` | boss | B_world | 3.4 | 3000 | Boss Tier 14; telegraph-taugliche Vorderseite |
| `enemy_debris` | enemy | C_space | 0.6 | 300 | Tier 15, swarm |
| `enemy_star_fighter` | enemy | C_space | 0.7 | 300 | Tier 15, fast |
| `enemy_defense_satellite` | enemy | C_space | 0.6 | 300 | Tier 15, swarm |
| `enemy_orbital_station` | enemy | C_space | 1.0 | 300 | Tier 15, tank |
| `enemy_star_fighter_squadron` | enemy | C_space | 1.2 | 450 | Tier 16, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_void_cruiser` | enemy | C_space | 0.7 | 300 | Tier 16, fast |
| `enemy_void_battleship` | enemy | C_space | 1.0 | 300 | Tier 16, tank |
| `boss_moon` | boss | C_space | 3.4 | 3000 | Boss Tier 16; telegraph-taugliche Vorderseite |
| `enemy_void_fleet` | enemy | C_space | 1.2 | 450 | Tier 17, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_fortress_ship` | enemy | C_space | 1.0 | 300 | Tier 17, tank |
| `enemy_void_armada` | enemy | C_space | 1.2 | 450 | Tier 18, swarm; Formation aus vereinfachten Einzelmodellen |
| `enemy_debris_field` | enemy | C_space | 1.2 | 450 | Tier 18, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_fortress_fleet` | enemy | C_space | 1.2 | 450 | Tier 18, tank; Formation aus vereinfachten Einzelmodellen |
| `boss_earth` | boss | C_space | 3.4 | 3000 | Boss Tier 18; telegraph-taugliche Vorderseite |
| `enemy_asteroid_field` | enemy | C_space | 1.2 | 450 | Tier 19, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_void_procession` | enemy | C_space | 1.2 | 450 | Tier 19, tank; Formation aus vereinfachten Einzelmodellen |
| `boss_jupiter` | boss | C_space | 3.4 | 3000 | Boss Tier 19; telegraph-taugliche Vorderseite |
| `enemy_void_dominion` | enemy | C_space | 1.2 | 450 | Tier 20, fast; Formation aus vereinfachten Einzelmodellen |
| `enemy_war_moon` | enemy | C_space | 1.0 | 300 | Tier 20, tank |
| `boss_sun` | boss | C_space | 3.4 | 3000 | Boss Tier 20; telegraph-taugliche Vorderseite |
| `player_form_1` | player | – | 1.1 | 2000 | Tier 1-4. Teilchen-Kern: glatte Leuchtkugel mit einem Ring. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus |
| `player_form_2` | player | – | 1.35 | 2000 | Tier 5-8. Molekuel/Zelle: Kern mit gebundenen Satellitenkugeln. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus |
| `player_form_3` | player | – | 1.35 | 2000 | Tier 9-14. Organismus: Kern mit Segmentpanzer. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus |
| `player_form_4` | player | – | 1.35 | 2000 | Tier 15-17. Raumkoerper: Kern mit Orbitalringen. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus |
| `player_form_5` | player | – | 1.35 | 2000 | Tier 18-20. Stern: Kern mit Korona-Zacken. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus |
| `proj_basic` | weapon | – | 0.24 | 60 | kleine Kugel, weisser Rand als eigenes Farbband |
| `proj_orb` | weapon | – | 0.65 | 160 | Orbit-Kugel, weisser Rand |
| `proj_sharp` | weapon | – | 0.5 | 60 | schlanke Nadel, zeigt nach vorn |
| `proj_bounce` | weapon | – | 0.4 | 100 | facettierte Kugel |
| `proj_clone` | weapon | – | 0.8 | 80 | Quader mit weissen Kanten |
| `proj_fleet` | weapon | – | 0.45 | 60 | Dreiecks-Gleiter |
| `proj_enemy` | weapon | – | 0.3 | 60 | dunkle Kugel mit hellem Kern (Bossschuss) |
| `weapon_tentacle_segment` | weapon | – | 0.4 | 80 | aneinanderreihbares Segment |
| `weapon_bar` | weapon | – | 6.0 | 120 | Leuchtbalken, Pivot Mitte |
| `weapon_shield_plate` | weapon | – | 1.0 | 80 | gebogene Platte fuer Bastion/Citadel |

## Blender-Agent 2: Umgebung und Loot

| ID | Kategorie | Band | Maß (m) | Max. Tris | Vorgabe |
|---|---|---|---|---|---|
| `pickup_xp_small` | pickup | – | 0.22 | 24 | Oktaeder grau-weiss, gelber Kern |
| `pickup_xp_medium` | pickup | – | 0.3 | 32 | wie small, zwei Facettenringe |
| `pickup_xp_large` | pickup | – | 0.4 | 48 | voll gelb |
| `pickup_heal` | pickup | – | 0.5 | 120 | weisses Plus mit gelbem Kern |
| `pickup_magnet` | pickup | – | 0.6 | 160 | Hufeisen dunkel, Pole weiss/gelb |
| `pickup_chest` | pickup | – | 0.9 | 400 | Kiste dunkel mit gelben Baendern; Objekte base und lid getrennt, Lid-Pivot am Scharnier |
| `pickup_orb_small` | pickup | – | 0.4 | 120 | Bonus-Orb |
| `pickup_orb_big` | pickup | – | 0.9 | 240 | Bonus-Orb gross mit Ring |
| `pickup_gear_matrix` | pickup | – | 0.6 | 160 | Ausruestungs-Drop: Wuerfelgitter |
| `pickup_gear_core` | pickup | – | 0.6 | 160 | Ausruestungs-Drop: Kern |
| `pickup_gear_heart` | pickup | – | 0.6 | 160 | Ausruestungs-Drop: Herz, abstrakt |
| `pickup_gear_element` | pickup | – | 0.6 | 160 | Ausruestungs-Drop: Hexagon |
| `tile_a_micro` | environment | A_micro | 4.0 | 64 | Offenes Relief-Ornament auf 4x4 m, nahtlos in X/Y, keine geschlossene Flaeche (Hintergrund-Shader bleibt sichtbar), flach, Oberkante Z<=0 |
| `border_a_micro` | environment | A_micro | 4.0 | 200 | Grenzsegment 4 m lang, kachelbar, max. 1,2 m hoch |
| `prop_membrane_fold` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_bubble_cluster` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_fiber` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_crystal` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_spore` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_droplet` | environment | A_micro | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `tile_b_world` | environment | B_world | 4.0 | 64 | Offenes Relief-Ornament auf 4x4 m, nahtlos in X/Y, keine geschlossene Flaeche (Hintergrund-Shader bleibt sichtbar), flach, Oberkante Z<=0 |
| `border_b_world` | environment | B_world | 4.0 | 200 | Grenzsegment 4 m lang, kachelbar, max. 1,2 m hoch |
| `prop_rock` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_plant_tuft` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_coral` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_crate_stack` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_buoy` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_ruin_block` | environment | B_world | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `tile_c_space` | environment | C_space | 4.0 | 64 | Offenes Relief-Ornament auf 4x4 m, nahtlos in X/Y, keine geschlossene Flaeche (Hintergrund-Shader bleibt sichtbar), flach, Oberkante Z<=0 |
| `border_c_space` | environment | C_space | 4.0 | 200 | Grenzsegment 4 m lang, kachelbar, max. 1,2 m hoch |
| `prop_asteroid_small` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_asteroid_large` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_wreck_panel` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_dust_ring` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_satellite_debris` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
| `prop_planetoid` | environment | C_space | 1.5 | 300 | Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch |
