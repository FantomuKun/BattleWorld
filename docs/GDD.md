# Game Design & Art Bible – „BattleWorld“ (Arbeitstitel)

Verbindliche Referenz für alle Agents. Vorlage: *Grow! - Incremental Survivor* (Atopia Studio). Belege und Messwerte: `docs/research/01-grow-analyse.md`.

**Tags:** **[V]** = aus der Vorlage belegt · **[K]** = Entscheidung des Kunden · **[S]** = unsere Setzung, frei tunebar, gehört in `src/config/`.
Bei Widerspruch gilt: [K] vor [V] vor [S].

## 1. Leitplanken

- **Ziel [K]:** Mechaniken und Art-Style so nah wie möglich an der Vorlage, aber in 3D im Browser.
- **Eigen sind:** Name, Logo, alle Texte, alle 3D-Modelle, Icons, Sounds. Es kommen keine Dateien, Bilder oder Texte der Vorlage ins Repo. Fiktive oder markenähnliche Namen sind in `docs/spec/` schon ersetzt.
- **Umfang v1 [K]:** Tier 1–20, 11 Bosse, Sieg nach dem Boss von Tier 20.
- **Nicht in v1:** Realities, Hell, Elites, Events, Ranglisten, Quests, Cloud-Save, IAP, Attacken ab Tier 22.
- **Sprache:** Deutsch, alle Strings in `src/ui/strings.js`.

## 2. Core Loop

Start-Attacke wählen → bewegen, Attacken feuern automatisch → Kills füllen den Tier-Balken → **„Du wächst!“**: 1 aus 3 Karten → nächstes Tier, Welt wechselt den Maßstab → auf Boss-Tiers erst Boss → Tod oder Sieg → Endergy und Ausrüstung bleiben → Upgrades kaufen → neuer Run.

**Zwei getrennte Fortschritte [V]:**

| | Quelle | Wirkung |
|---|---|---|
| **Level** | XP | erhöht ATK/HP/DEF/LCK über die Matrix (Start: je +1 pro Level). Keine Kartenwahl |
| **Tier** | Kills | Kartenwahl, neue Gegner, Maßstabswechsel, neue Form an den Bandgrenzen |

## 3. Steuerung

| Aktion | Tastatur/Maus | Touch |
|---|---|---|
| Bewegen | WASD/Pfeile, oder Maustaste halten (Joystick am Klickpunkt) | Floating-Joystick |
| Dash | Leertaste | Button bzw. zweiter Finger |
| Freeze / Hold | Q / E | runde Buttons links/rechts |
| Karte wählen | 1–5 oder Klick | Tippen |
| Pause | Esc | Pause-Button |

Dash: 3 m, 3 s Cooldown, 0,25 s unverwundbar [S]. Verfügbar ab dem ersten Boss-Sieg (Vorlage: Boss-Unlock [V]).

## 4. Regeln und Formeln

### 4.1 Spieler [V]
```
ATK = (10 + flatATK) * (1 + ATK%/100)          HP, DEF, LCK analog
MaxHealth = HP * 10 * (1 + Life%/100)
Hit = ATK * Dmg%/100 * SlotBonus * Attack%/100
Crit: 5 % Start, Crit Damage 200 %; Crit über 100 % = Supercrit (x4 zusätzlich)
XP(L -> L+1) = 2*L
```
Caps: Crit 150 %, Attack Speed 500 %, Resilience 90 %, Projectiles 20, Size 500 %.

**Schaden am Spieler, in dieser Reihenfolge:** `d = EnemyDMG * Enrage` → `d *= 1 - Resilience` → `d -= min(DEF, 0.75*d)` → `d = max(d, 0.05*MaxHealth)`. Trefferintervall pro Gegner 0,5 s [S].

### 4.2 Gegner
- Level, HP, DMG stehen fertig in `docs/spec/enemies.json` [V]. **Nicht** erneut aus Formeln berechnen, keine weiteren Faktoren anwenden.
- `XP = 5L + L²/12`, `Matter = 18 + 2L + 2.5*sqrt(L)`. Boss: Level = höchstes Level im Tier, XP und Matter ×3.
- Globale Tuning-Faktoren `enemyHpMul`, `enemyDmgMul` je Tier in der Config, Start 1,0 [S].
- HP erreichen 7·10¹⁰: `Float64Array` für HP und Schaden.

| Rolle | Speed [S] | Verhalten [S] |
|---|---|---|
| swarm | 2,0 m/s | direkt zum Spieler, Separation |
| fast | 3,5 m/s | kurze Sprints: 1,2 s laufen, 0,4 s zögern |
| tank | 1,2 m/s | direkt, 80 % weniger Knockback |
| boss | 1,5 m/s | siehe 4.5 |

Spieler-Speed 4,0 m/s [S].

### 4.3 Tiers und Spawns [V]

| Tier | 1 | 2 | 3–8 | 9–14 | 15–20 |
|---|---|---|---|---|---|
| Kills bis voll | 20 | 35 | 50 | 70 | 80 |
| Max. gleichzeitig | 65 | 80 | 100 | 100 | 100 |

- Jeder Kill ruft 2 neue Gegner bis zum Maximum. Start 12 Gegner [S], Spawn 1–2 m außerhalb des Bildes [S].
- Pool: aktuelles und vorheriges Tier, Gewicht 80/20 [S]. Kill aus dem Vortier zählt 0,25 [V].
- Tier 9 wählt 50/50 den Pfad **sea** oder **land**, gültig bis Tier 14 [V]. Feld `path` in den Daten.
- Boss-Tiers: 2, 6, 8, 11, 14, 16, 18, 19, 20. Voller Balken spawnt den Boss, sein Tod beendet das Tier.
- **Enrage** nach 60 s im selben Tier: +30 s → Schaden ×5, Speed ×2,5; +60 s → ×10, ×4; danach ×1,2 bzw. ×1,1 pro Sekunde. Während eines Bosskampfs startet der Timer neu [S].

### 4.4 Karten [V]
- 3 Karten, 4. und 5. per Endergy-Upgrade. Mögliche Fusion **zusätzlich**. 1 Reroll gratis pro Run [S], weitere kaufbar.
- Attacken-Karten: neue Attacke, solange einer der 6 Slots frei ist. Attacken haben keine eigenen Level.
- Stat-Karten: Attack Speed +10, Size +10, Damage +10, Crit +5, Crit Damage +20, Resilience +5, Life +10, XP +5, Move Speed +5 (%), Projectile +1.
- Rarity nur bei Stat-Karten, `r = LCK / Level`: Normal 1000 (×1), Uncommon 120r (×1,25), Rare 20+5r² (×1,5), Epic 4r² (×1,75), Legendary 2,5r² (×2). Projectile +1 hat keine Rarity.

### 4.5 Bosse [S] (Muster der Vorlage sind nicht dokumentiert)
Alle: Kontaktschaden, HP-Anzeige im oberen Balken, Telegraph 1 s in Weiß vor jedem Angriff. Unter 50 % HP 30 % kürzere Pausen. Pro Boss zwei Muster aus:

| Muster | Ablauf |
|---|---|
| Charge | gerade Linie, 8 m in 0,6 s |
| Radial | 12 Projektile im Kreis, 5 m/s |
| Ring | Druckwelle bis 5 m, mit einer Lücke von 60° |
| Summon | 6 Swarm-Gegner des Tiers |

Zuteilung: T2 Charge+Radial · T6 Radial+Summon · T8 Charge+Ring · T11 Charge+Radial · T14 Radial+Summon · T16 Ring+Summon · T18 Ring+Radial · T19 Ring+Charge · T20 alle vier.

### 4.6 Freeze, Hold, Second Chance [V]
Freeze: Gegner 5 s eingefroren, Bosse nicht. Hold: Tier-Balken und Enrage 20 s angehalten. Second Chance: einmal zurück mit 30 % HP, Rückstoß, 1 s unverwundbar. Je 1× pro Run, per Endergy freigeschaltet.

## 5. Loot und Meta

### 5.1 Loot im Run

| Objekt | Quelle | Wirkung | Tag |
|---|---|---|---|
| XP | jeder Kill, sofort | volle Gegner-XP | [V] |
| XP-Gem klein/mittel/groß | 12 / 4 / 1 % je Kill | Bonus: 1× / 3× / 10× Gegner-XP | [K], Werte [S] |
| Heil-Item | 0,6 % je Kill, 100 % beim Boss | 15 % MaxHealth | [K], Werte [S] |
| Magnet | 0,3 % je Kill | zieht alle Gems und Heil-Items ein | [K], Werte [S] |
| Truhe | jeder Boss, sonst 0,2 % | eine zusätzliche Karte (3 zur Wahl) | [K], Werte [S] |
| Bonus-Orb klein | alle 10 s, max. 10, in 3,5–9 m | dauerhafter Run-Bonus | [V] |
| Bonus-Orb groß | 3 pro Phase (T1–8, 9–14, 15–20), in 14–22 m | großer Bonus, teils Fusions-Voraussetzung | [V] |
| Ausrüstung | 4 % je Kill, Matrix 33 % je Boss | siehe 5.2 | [V] |

Orb-Werte groß/klein: XP, Resilience, Crit, Move Speed +5/+1; Damage, Attack Speed, Size +10/+2; Crit Damage +20/+4; Projectile +1/–. Pickup-Radius 1,5 m [S]. Radar-Pfeile zeigen auf große Orbs [V: kaufbar; bei uns ab Start, S].

### 5.2 Dauerhaft (localStorage, versioniertes Schema)
- **Endergy [V]:** Boss gibt `Tier`, Duplikat-Drops geben 1 [S]. Shop v1 mit Einträgen aus `docs/research/data/endergy_upgrades.json`: Reroll, Second Chance, Kartenwahl, Projectile, Freeze, Hold, Matter/XP/Speed/Size/Resilience/Lifesteal %. Danach wiederholbar +5 % Damage, +10 % Crit Damage, +10 % Life.
- **Ausrüstung [V]:** Slots Matrix, Core, Heart, 8 Elements. Werte aus `docs/research/data/items.json`, nur Items, deren Quelle in Tier 1–20 liegt. Besseres Item wird automatisch angelegt, umrüsten im Entity-Menü [S].
- **Matter [V]:** kauft Hauptwerte: Stufe n kostet `100 * 1.15^n`, gibt +2 % auf ATK, HP, DEF oder LCK [S].

### 5.3 Balancing-Ziel [S], per Simulation nachzuweisen
Erster Run endet um Tier 3–5 (Median 3; mit dem einfachen Bot enden 12 von 60 ersten Runs in Tier 2 und 2 in Tier 6). Tier-8-Boss nach etwa 5–8 Runs, Tier 20 nach etwa 20–30 Runs. Ein Run dauert 3–10 Minuten (ursprünglich 5–20; nach der Simulation bewusst gekürzt, damit ein Run auf dem Handy in eine Pause passt).

**Schonphase in Tier 1:** In den ersten 30 s eines Runs liegt mindestens 1 s zwischen zwei Kontakttreffern. Start mit 8 Gegnern, das Limit wächst um 0,5 pro Sekunde, Fast ab 5 s, Tank ab 12 s. Wer stillsteht, überlebt im Median mindestens 20 s, nie unter 12 s.

**HP-Kurve:** Gegner-HP = Daten × `hpMul[tier]`, Bosse zusätzlich × `bossHpMul[tier]` (`src/config/game.js`). Kontaktradius der Bosse = 0,75 × Trefferradius. Leech heilt nie nach einem tödlichen Treffer. Fallen Spieler und Boss im selben Schritt, zählt in T20 der Sieg, in allen anderen Tiers der Tod.

**Umrüsten in der Pause:** Der Lebensanteil bleibt gleich (10 % bleiben 10 %). Level, Karten und im Run gefundene Ausrüstung füllen das zusätzliche Leben auf.

## 6. Art Bible

### 6.1 Look
Flache, unbeleuchtet wirkende Farben, Graustufen plus **ein** warmes Gelb. Keine Texturen auf Modellen, keine PBR-Glanzlichter, keine harten Schlagschatten. Volumen kommt aus 2–3 klar getrennten Tonwerten pro Modell und runder Silhouette. **Gelb gehört dem Spieler**, seinen Attacken und wertvollen Drops. Gegner sind grau, schwarz oder weiß; höchstens ein kleiner gelber Akzent (Tank: ja, sonst nein).

### 6.2 Palette (Hex in sRGB, nur diese)

| Rolle | Hex |
|---|---|
| Gelb Haupt | `#F7D358` |
| Gelb hell / dunkel (Volumen) | `#FFE68A` / `#C9A63A` |
| Weiß (Ränder, Kerne) | `#FFFFFF` |
| Gegner hell / Mitte / dunkel | `#DCDCDC` / `#8C8C8C` / `#434343` |
| Schwarz (Pupillen, Tiefen) | `#0A0A0A` |
| Hintergrund Band A (T1–8) | Wolken `#949494`–`#A4A4A4`, Licht bis `#E4E4E4` |
| Hintergrund Band B (T9–14) | ruhiger, `#A8A8A8`–`#BABABA` |
| Hintergrund Band C (T15–20) | T15–16 `#BABABA` → ab T17 `#0C0C0C` mit Nebel bis `#6D6D6D` |
| UI-Panel / Karte / Track | `#3C3C3C` 85 % / `#222222` / `#4C4C4C` |

Auf dunklem Hintergrund (ab T17) bekommen dunkle Gegner einen hellen Rand (Instanz-Attribut), sonst sind sie unlesbar.

### 6.3 Kamera
Orthografisch, 75° Neigung (fast Draufsicht, Volumen bleibt sichtbar), kein Yaw. Hochformat: 10 m sichtbare Breite; Querformat: 17 m sichtbare Höhe. Spieler mittig, Kern immer 1,0 m = 10 % der Breite im Hochformat.

### 6.4 Proportionen (m)
Spieler-Kern 1,0 (Form 1 gesamt 1,1; Formen 2–5 mit Anbauten gesamt 1,35, Treffer- und Kontaktradius bleibt 0,5) · Halos 1,35 / 1,7 / 2,0 / 2,4 mit Deckkraft 0,65 → 0,15 · Swarm 0,6 · Fast 0,7 · Tank 1,0 · Formation 1,2 · Boss 3,4 · Orbit-Kugel 0,65 auf Radius 2,3 · Projektil 0,24 · Ring außen 4,5, Strich 0,33 · Kegel 3,7.

### 6.5 Formsprache

| Band | Welt | Formen |
|---|---|---|
| A, T1–4 | Teilchen, Atome | Polyeder, Kugeln, Bahnringe |
| A, T5–6 | Moleküle | verbundene Kugel-Cluster; Boss DNA als Doppelhelix |
| A, T7–8 | Mikroben | Kapseln, Stachelkugeln, Blobs; Boss Bärtierchen, segmentiert |
| B, T9–10 | Tiere (sea/land) | runde Low-Poly-Körper, Kopf ≈ 40 % der Länge |
| B, T11–14 | Fahrzeuge (sea/land) | kantige, spielzeughafte Blockformen |
| C, T15–18 | Raumfahrt, Trabanten | Dreiecke, Platten, Ringe; eigenes Design, keine Anlehnung an Filmmarken |
| C, T19–20 | Planeten, Sonne | große Kugeln mit Bändern, Ringen, Korona |

Rollen müssen ohne Farbe erkennbar sein: Swarm kompakt-rund, Fast länglich mit Spitze nach vorn, Tank breit und schwer, Boss mehrteilig.

### 6.6 Wachstum [K]
- **Jeder Tier-Aufstieg (1,2 s):** gelber Schockring, alte Gegner schrumpfen auf 30 % und lösen sich auf, Hintergrund zoomt heraus.
- **Formwechsel** bei Tier 5, 9, 15, 18 (`player_form_1..5`): Kern flasht weiß, alte Form implodiert, neue wächst elastisch auf Skalierung 1,0 (Overshoot 1,25; Kern 1,0 m). Bildschirmgröße bleibt gleich.

### 6.7 Arena
160 × 160 m, Spieler startet mittig, Grenze aus `border_*`-Segmenten. Der Boden ist der Hintergrund-Shader; `tile_*` liegt als durchscheinendes Relief (Deckkraft 0,25) darüber. Kacheln und Deko wechseln pro Band. Deko hat keine Kollision.

### 6.8 Feedback
Treffer: 60 ms Weiß-Flash, Scale-Punch 1,15, Knockback 0,15 m. Tod: 4–6 Splitter, 0,3 s. Damage Numbers `11.1k` in Weiß mit dunkler Kontur, Crit größer und gelb. Level-Up: „+N Level“ neben der Levelanzeige. Kein Vollbild-Blitz, Option „Effekte reduzieren“.

## 7. UI

Schrift **Open Sans SemiBold** (OFL, lokal eingebunden). Referenz-Canvas 738 × 1600, Maße in Prozent der Breite übernehmen; Querformat: HUD max. 560 px breite Spalte oben und unten, mittig.

| Bereich | Inhalt |
|---|---|
| Oben | „Tier N“ links, Bandname rechts, Tier-Balken (beim Boss: dessen HP und Name); Level; Run-Timer; Kill-Zähler [K]; Pause |
| Unter dem Balken | ein- und ausklappbares Gegner-Panel mit Icon, Level, HP, DMG |
| Am Spieler | Dash-Balken, Radar-Pfeile |
| Unten | 6 runde Attacken-Slots, Freeze/Hold, HP-Balken mit Zahl, **XP-Leiste [K]** dünn darunter, Matter/Endergy, ATK·HP·DEF·LCK |

**Screens:** Preloader · Titel (Start, Entity, Endergy, Optionen) · Start-Attacke wählen · HUD · Karten (dunkles Overlay, „Du wächst!“, 3 Karten untereinander, Reroll) · Truhe · Pause · Game Over / Sieg (Tier, Zeit, Kills, Level, Endergy, Ausrüstung, „Nochmal“) · Entity-Menü · Endergy-Shop · Matter-Shop.
Zahlenformat: ab 10 000 als k, M, B, T mit einer Nachkommastelle.
