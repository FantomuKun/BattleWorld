# Feature-, Waffen- & Upgrade-Liste v1

Regeln und Formeln stehen im GDD. **Schaden in % und Rezepte stammen aus der Vorlage** (`docs/spec/attacks.json`), Cooldowns, Reichweiten und Winkel sind unsere Startwerte (nur das Projectile-Intervall 0,55 s ist belegt).

## 1. Attacken

| Attacke | Schaden % | Cooldown s | Reichweite | Verhalten | Freischaltung | Startwahl |
|---|---|---|---|---|---|---|
| Projectile | 100 | 0,55 | 8 m | schießt auf den nächsten Gegner, +1 Schuss je Projectile | Start | ja |
| Aura | 20 | 0,4 | 2,2 m | Schadenszone um den Spieler, Tick | Start | ja |
| Clone | 250 | 4 | Bild | Quader fliegt geradeaus und prallt am Bildrand ab | Start | ja |
| Bounce | 100 | 1,2 | 6 m | Kugel springt 4× zum nächsten Gegner | Boss Tier 11 | ja |
| Orbit | 100 | 0,5 | 2,3 m | 6 Kugeln kreisen; Treffer je Gegner alle 0,5 s | Start | ja |
| Breath | 100 | 1,0 | 3,7 m | Kegel 50° in Blickrichtung | Start | nein |
| Tentacle | 80 | 1,2 | 3,5 m | 2 Tentakel schwingen seitlich 120° | Boss Tier 6 | ja |
| Tail | 120 | 1,0 | 3,0 m | Kegel 60° nach hinten | Start | nein |
| Wings | 120 | 1,0 | 3,3 m | 2 Kegel 45° links und rechts | Start | nein |
| Rapid Fire | 50 | 0,18 | 6 m | Dauerfeuer auf nahe Gegner | Start | ja |
| Pulse | 100 | 2,5 | 4,0 m | Schockwelle mit 1 m Knockback | Boss Tier 14 | ja |
| Ring | 150 | 0,6 | 4,5 m | Ring schädigt alles auf der Ringlinie | Boss Tier 19 | ja |
| Sharp Shot | 65 | 0,9 | 12 m | Nadel, durchschlägt 3 Gegner | Boss Tier 11 | ja |
| Fleet | 220 | 3,0 | Bild | 3 Gleiter fliegen in Staffel durchs Bild | Boss Tier 14 | ja |
| Ray | 50 | 0,5 | 3,7 m | 4 diagonale Kegel 40°, drehen langsam | Boss Tier 20 | ja |

Size skaliert Reichweite und Projektilgröße, Attack Speed teilt den Cooldown. Projectiles wirkt auf Projectile, Orbit, Bounce, Rapid Fire, Sharp Shot und Fleet.

## 2. Fusionen

Voraussetzung: alle Zutaten im selben Run, dazu der genannte große Bonus-Orb. Die Fusion ersetzt ihre Zutaten und macht Slots frei.

| Fusion | Zutaten | Orb-Bonus | Schaden % | Verhalten |
|---|---|---|---|---|
| Bastion | Breath + Tail + Wings | – | 150 | Breath, Tail und Wings als geschlossener Rundum-Kegel |
| Armed Nef | Fleet + Bounce | – | 250 | Gleiter, deren Schüsse abprallen |
| Radiation | Ray + Ring | Size | 120 | pulsierender Ring mit Strahlenkegeln |
| Barrage Fire | Sharp Shot + Rapid Fire | +1 Projectile | 60 | Dauerfeuer aus Nadeln |
| Repulsion | Tentacle + Pulse | Resilience | 100 | Tentakel stoßen Gegner 1,5 m weg |
| Impact Salvo | Barrage Fire + Pulse | Attack Speed | 65 | Nadeln mit kleiner Schockwelle beim Einschlag |
| Burst | Orbit + Projectile | Damage | 150 | Orbit-Kugeln schießen Projektile nach außen |
| Citadel | Bastion + Aura | Size + Crit Chance | 200 | Bastion plus dauerhafte Aura mit Schildplatten |
| Stasis Field | Bounce + Ring | Resilience | 150 | Ring verlangsamt Gegner um 50 % |
| Sentinel | Fleet + Orbit | – | 400 | Gleiter kreisen und feuern |
| Bar | Tail + Breath | – | 200 | rotierender Balken, 6 m, 1 Umdrehung/2 s |
| Cross | Bar + Wings | Speed | 225 | zwei gekreuzte Balken |
| Cardinal | Cross + Ray | Crit Chance | 250 | Kreuz plus 4 diagonale Kegel |
| Laser | Rapid Fire + Bar | Damage | 500 | gebündelter Strahl auf das nächste Ziel, dreht nach |
| Knock | Bounce + Pulse | XP | 50 | springende Kugel mit Knockback |
| Volley | Projectile + Sharp Shot + Rapid Fire | – | 100 | Fächer aus 5 Projektilen, durchschlagend |
| Helios | Wings + Ray | Speed | 225 | 4 breite rotierende Kegel |
| Irradiation | Radiation + Aura | Size + Damage | 175 | Radiation plus Aura über die volle Fläche |

## 3. Feature-Pakete

**M** = Muss für v1, **S** = Soll. Jedes Paket ist fertig, wenn das Abnahmekriterium per automatischem Test oder Screenshot belegt ist.

### Gameplay-Agent 1 (`src/engine`, `src/entities`, `src/systems`)

| ID | Paket | Prio | Abnahme |
|---|---|---|---|
| G1-01 | Renderer, Kamera, Resize, Loop (60 Hz fest, Interpolation), Pause | M | Hoch-/Querformat korrekt, Tab-Wechsel pausiert, keine Konsolenfehler |
| G1-02 | Eingabe: Tastatur, Maus-/Touch-Joystick, Dash | M | Playwright bewegt die Figur mit allen drei Eingaben |
| G1-03 | Horde: Pools, Instancing, Spatial Grid, Rollenverhalten, Separation | M | 500 Gegner im Budget der Technik-Spezifikation |
| G1-04 | Tier-Director: Kills, Spawns, Pfadwahl, Enrage, Boss-Tiers | M | simulierter Durchlauf Tier 1–20 auf beiden Pfaden |
| G1-05 | Kampf: Formeln 4.1/4.2 | M | Unit-Tests gegen Handrechnung |
| G1-06 | 15 Attacken | M | Test je Attacke: trifft, respektiert Cooldown und Size |
| G1-07 | 18 Fusionen | M | Test je Fusion |
| G1-08 | Bosse, 4 Muster, Telegraphs | M | jeder der 11 Bosse besiegbar, Telegraph sichtbar |
| G1-09 | Maßstabswechsel, Hintergrund, Arena, Formwechsel | M | Screenshot-Folge Tier 4→5, 8→9, 16→17 |
| G1-10 | Freeze, Hold, Second Chance | M | Unit-Tests |
| G1-11 | Headless-Balancing-Simulation mit einfachem Bot | M | Bericht zeigt Ziele aus GDD 5.3 |

### Gameplay-Agent 2 (`src/ui`, `src/progression`, `src/fx`, `src/engine/assets.js`)

| ID | Paket | Prio | Abnahme |
|---|---|---|---|
| G2-01 | Level, Stats, Matrix-Wirkung | M | Unit-Tests |
| G2-02 | Karten: Pool, Rarity, Reroll, Fusionsangebot | M | Verteilungstest über 100 000 Ziehungen |
| G2-03 | Loot: Gems, Heilung, Magnet, Truhe, Orbs, Ausrüstung | M | Test je Objekt |
| G2-04 | HUD und alle Screens aus GDD 7 | M | Screenshots 390×844 und 1440×900, per Tastatur bedienbar |
| G2-05 | Endergy-, Matter-, Entity-Menü, Speicherung | M | Neuladen erhält den Stand, defekter Speicherstand stürzt nicht ab |
| G2-06 | Damage Numbers, HP-Balken, Partikel, Flash, Knockback-Optik | M | im Draw-Call-Budget, keine Allokationen pro Frame |
| G2-07 | Asset-Loader, Preloader, Platzhalter-Fallback, Cache | M | fehlende `.glb` meldet Fehler und nutzt Platzhalter |
| G2-08 | `.glb`-Integration (Phase 3) | M | alle Assets aus `docs/spec/assets.json` geladen, 0× 404 |
| G2-09 | Optionen: Effekte reduzieren, Grafikqualität, Lautstärke | S | wirkt sofort |
| G2-10 | Sound, prozedural per WebAudio | S | abschaltbar, keine externen Dateien |

### Schnittstelle zwischen den Gameplay-Agents
`systems/` kennt weder DOM noch three.js. Kommunikation über einen Event-Bus mit wiederverwendeten Event-Objekten: `kill`, `hit`, `playerHit`, `levelUp`, `tierFull`, `bossSpawn`, `bossDead`, `tierUp`, `pickup`, `gameOver`, `victory`. Details in `docs/TECH_SPEC.md`.
