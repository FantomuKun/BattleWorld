# 01 – Analyse "Grow! - Incremental Survivor" (Research-Agent 1, Fassung 2)

Stand: 2026-12-23. Wiki-Regeln gelten für Spielversion 1.5.5, der Store steht bei 1.6.2.

**Tags:** **[BELEGT]** = Seite oder Bild selbst geöffnet (Quelle Q…, Bild S…) · **[SUCHTREFFER]** = nur Such-Zusammenfassung · **[ABGELEITET]** = Schluss mit Begründung · **[ANNAHME]** = unsere Setzung.

**Zielbild:** Regeln, Systeme und Zahlen folgen der Vorlage so genau wie belegt. **Eigenständig** sind Name und Logo, Spielfigur, Gegner-Designs, Tier-Themen (Levels), Icons und UI-Grafik, Musik und Sound sowie alle Texte. Die Vorlage ist das aktuell vertriebene Werk eines Solo-Entwicklers; ihre Figuren, Grafiken und Levels werden nicht nachgebaut. Namen der Vorlage stehen hier und in `data/` nur als Referenz-IDs.

---

## 1. Steckbrief

| | |
|---|---|
| Titel | Grow! - Incremental Survivor (auch "GR0W!") [BELEGT Q1, Q3] |
| Entwickler | Atopia.studio, Solo-Entwickler, Reims [BELEGT Q2]; Person: Thibault Brouardelle [BELEGT Q1] |
| Plattformen | Android, iOS [BELEGT Q2]; 50K+ Downloads, 1,28K Reviews, Version 1.6.2, Update 17.12.2026 [BELEGT Q1] |
| Release | 02.06.2026 [BELEGT Q3] |
| Genre | Incremental Survivor-like, 2D [BELEGT Q3] |
| Monetarisierung | Free, keine Werbung, optionale IAP [BELEGT Q1, Q2] |
| Verdict | **CONFIRMED** (Titel + Genre). Ob der Kunde dieses Spiel meint, hat er nicht bestätigt. |

Verworfene Kandidaten [alle SUCHTREFFER]: Grow Survivor (gitae park, Clicker-Shooter), Grow Survivor: Idle Clicker (PixelStar), Grow Shooter: Survivor RPG, SLORP: 3D Horde Survival (kein Wachstum), Grow to Survive (PC, anderes Genre).

---

## 2. Mechaniken

### 2.1 Core Loop

1. Run in einem Tier starten, mit einer gewählten Start-Attack [BELEGT Q6, Q7].
2. Bewegen; Attacks feuern automatisch [BELEGT Q2]. Dazu **Dash** (per Boss freigeschaltet), **Freeze** und **Hold** (gekauft) [BELEGT Q4, Q8].
3. Jeder Kill gibt sofort XP und Matter und ruft 2 neue Gegner [BELEGT Q5].
4. Kill-Balken voll → **Tier-Bonus-Karte** → nächstes Tier. Auf Boss-Tiers erscheint erst der Boss [BELEGT Q5].
5. Tod → Run-Ende; dauerhaft stärker werden über Gear, Matter, Endergy [BELEGT Q4, Q9].
6. Nach dem letzten Boss: Glitch-Phase → "Exit simulation" → höhere Reality [BELEGT Q10].

**Zwei getrennte Fortschritte, wichtig für die Engine:**
- **Level (XP)**: erhöht nur die Hauptwerte über die ausgerüstete Matrix (Start: +1 ATK/HP/DEF/LCK pro Level). **Keine** Kartenwahl [BELEGT Q5, Q11].
- **Tier (Kills)**: bringt Kartenwahl "YOU ARE GROWING!" und neue Gegner [BELEGT Q5, S4].

Run-Länge: nirgends festgelegt. Steuerung: Touch, Schema nicht dokumentiert, in keinem Screenshot ein sichtbarer Joystick; Controller-Support ab 1.6.2-Notes [BELEGT Q1]. Für uns: Floating-Joystick + WASD, Dash auf zweiten Finger / Leertaste [ANNAHME].

### 2.2 Formeln [alle BELEGT Q5]

**Spieler**
```
ATK = (10 + flatATK) * (1 + ATK%/100)        (HP, DEF, LCK analog)
MaxHealth = HP * 10 * (1 + Life%/100) * (1 + OverallLife/100)
Hit = ATK * Dmg%/100 * (1 + OverallDMG/100) * SlotBonus * Attack%
XP(L -> L+1) = 2*L            XP gesamt bis Level L = L*(L-1)
XP/Kill = EnemyXP * (1 + XPbonus/100) * 1.5^Reality (* Hell-Faktoren)
```
**Schaden am Spieler, in dieser Reihenfolge**
```
d = EnemyDMG * Enrage
d *= (1 - OverallRes/100)      max 90 %
d *= (1 - Resilience/100)      max 90 %
d -= min(DEF, 0.75*d)
d  = max(d, 0.05*MaxHealth)
```
**Gegner** (L = Gegner-Level)
```
HP  = (10 + 50L + 0.05L^2) * HP%  * tierF * pathF * realityHP  * earlyF
DMG = (20 +  5L + 0.005L^2) * DMG% * tierF * pathF * realityDMG * earlyF + earlyBonus
XP  = XP% * (5L + L^2/12)          Matter = Matter% * (18 + 2L + 2.5*sqrt(L))
tierF: T1-6 = 0.35+0.108(T-1); T7-8 = 1.0; T9-14 = 0.85; T15+ = 0.55
pathF: T1-8 = 1; T9-14 = 0.8; T15+ = 0.6
earlyF = 0.65 (T1-8, nur Reality 0); earlyBonus: T1 +15, T2 +40, T3 +70, T4-6 +100
Boss: HP x4, DMG x1.5, XP x3, Matter x3
```
**Gegenprobe mit Screenshots** [ABGELEITET]: Bestiary-HP × Reality-Faktor trifft die HUD-Werte (Quark 21×2 = 42 in S4; Water Molecule 10.502×6 = 63,0k in S3; Tardigrade 17,9M×2 = 35,8M in S5), MaxHealth = HP×10 passt zu S4 (545 → 5450). Die Bestiary-Werte enthalten `earlyF` offenbar **nicht** (Gluon L3: 56 = ohne 0,65). Ob das Spiel in Reality 0 zusätzlich 0,65 anwendet, ist nicht am Bild prüfbar.

### 2.3 Werte, Caps, Konstanten [BELEGT Q5, Q12]

| Wert | Start | Cap |
|---|---|---|
| Crit | 5 % | 150 % (über 100 % = Supercrit, ×4 zusätzlich) |
| Crit Damage | 200 % | – |
| Dmg | 100 % | – |
| Attack Speed | 100 % | 500 % |
| Resilience | 0 % | 90 % |
| Projectiles | 1 | 20 |
| Size | 100 % | 500 % |
| Move Speed, XP, Leech | 100 %, 0, 0 | – |

- Basis-Projectile: alle **0,55 s** (500 %: 0,11 s). Andere Cooldowns sind nicht veröffentlicht.
- Leech: Heilspeicher, fließt mit max. 50 % MaxHealth/s zurück. Sonst keine Heilung im Run.
- LCK bestimmt die Karten-Rarity und Matter.

### 2.4 Tiers, Spawns, Enrage [BELEGT Q5]

| Tier | 1 | 2 | 3–8 | 9–14 | 15–28 | 29 | 30 | 31 | 32 | 33+ |
|---|---|---|---|---|---|---|---|---|---|---|
| Kills | 20 | 35 | 50 | 70 | 80 | 20 | 40 | 60 | 70 | 100 |
| Max. Gegner | 65 | 80 | 100 | 100 | 100 | 10 | 30 | 50 | 70 | 100 |

- Spawn-Pool: aktuelles + vorheriges Tier, gewichtet. Kill eines Vortier-Gegners zählt 0,25.
- Boss-Tiers: 2, 6, 8, 11, 14, 16, 18, 19, 20, 22, 24, 26, 28, 33, 34. Voller Balken spawnt den Boss, sein Tod beendet das Tier.
- Tier 9: 50/50 Pfad **Sea** oder **Land**.
- **Enrage** nach 60 s im selben Tier (linear interpoliert): +30 s → Schaden ×5, Speed ×2,5; +60 s → ×10, ×4; danach ×1,2 bzw. ×1,1 pro Sekunde.

### 2.5 Freeze, Hold, Dash, Second Chance

| | Wirkung | Herkunft |
|---|---|---|
| Freeze | alle Gegner 5 s eingefroren, 1×/Run (+1 kaufbar; Bosse erst mit "Freeze Boss") | Endergy Seite 10, 600 [BELEGT Q8] |
| Hold | Tier-Balken 20 s angehalten, 1×/Run (+1 kaufbar) | Seite 7, 400 [BELEGT Q8] |
| Dash | Ausweich-Sprint mit Ladebalken unter der Figur; Cooldown und Distanz unbekannt | Boss-Unlock [BELEGT Q10, S3] |
| Second Chance | 1×/Run mit 30 % HP zurück, Rückstoß, 1 s unverwundbar | Seite 1, 50 [BELEGT Q5, Q8] |

### 2.6 Pickups

- **Exploration-Orbs** (die einzigen Aufsammel-Objekte): dauerhafte Run-Boni, teils Fusions-Voraussetzung. Groß: 3 pro Phase, 1400–2200 Einheiten entfernt. Klein: alle 10 s einer, 350–900, max. 10. Werte groß/klein: XP, Resilience, Crit +5/+1 %; Crit Damage +20/+4 %; Damage, Attack Speed, Size +10/+2 %; Move Speed +5/+1 %; Projectiles +1/– [BELEGT Q5]. Phasen: T1–8, 9–14, 15–20, 21–24, 25–28, 29–33, 34.
- **Radar** (Upgrade): gelbe Pfeile mit Distanzzahl am Figurenumfeld [BELEGT Q8, S3] + [ABGELEITET: Pfeile = Radar].
- **XP-Gems, Heil-Items, Magnete, Truhen:** In Formelseite, Item-Listen und allen 344 Wiki-Seiten kein Hinweis; XP kommt direkt beim Kill. [ABGELEITET: existieren nicht]
- Item-Drops: Basis 4 % (Reality 0) + Loot %; Träger fliehen unter 50 % HP. Duplikate werden zu Endergy + Matter [BELEGT Q5].

---

## 3. Gegner & Bosse pro Tier

Vollständig in `data/enemies.json`: **129 Tier-Einträge (davon 17 Bosse)** plus 36 Elites, Hell-, Sin-Rift- und Glitch-Gegner (nur Namen) [BELEGT Q13]. Werte Reality 0.

| Tier | Gegner: Level / HP / DMG | Boss: HP / DMG |
|---|---|---|
| 1 | Quark 1/21/9 · Gluon 3/56/12 · Neutrino 5/119/19 | – |
| 2 | Proton 8/189/28 · Neutron 12/311/41 · Helium Nucleus 15/424/48 | Alpha Particle 2.453/101 |
| 3 | Hydrogen 30/880/99 · Deuterium 40/1.420/142 · Helium 50/1.790/160 · Lithium 65/2.751/269 | – |
| 4 | Carbon 85/3.115/324 · Nitrogen 110/4.534/467 · Oxygen 140/6.462/606 · Iron 175/10.404/918 | – |
| 5 | Water 220/10.502/1.065 · CO2 280/15.423/1.559 · Ammonia 340/21.386/1.977 · Ozone 420/34.991/3.052 | – |
| 6 | Glucose 520/35.182/3.535 · Amino Acid 650/71.603/6.707 · Protein 800/64.089/6.426 | DNA 534.053/18.727 |

Alle Bosse: Alpha Particle (T2), DNA (6), Tardigrade (8), Captain's Tank / Corvette (11), Mechanical Titan / Aircraft Carrier (14), Luna (16), Terra (18), Jupiter (19), The Sun (20), Black Hole (22), Galaxy (24), Cosmic Aberration (26), Universe (28), Multiverse (33), Everything and Nothing Deus (34) [BELEGT Q13].

- **Boss-Angriffsmuster: nirgends dokumentiert.** Im Screenshot ist der T8-Boss ein sehr großer, mehrteiliger Körper (ca. 34 % Screen-Breite) mit HUD-Eintrag und Balken oben [BELEGT S5]. Verhalten für uns: Verfolgen mit Kontaktschaden, optional Charge mit 1 s Telegraph [ANNAHME].
- **Elites** nur ab Reality 4 und in Hell; Wurf nach jeder Tier-Karte mit Basis 3–8 % + Event % [BELEGT Q5].
- **Events/Rifts** ab erstem Exit: Chance 3 % + Event %, 150 Kills, Stärke ×1,5–2, gibt eine Karte [BELEGT Q5].
- Gegner-Speed, Trefferintervall, Spawn-Gewichte, Größen in Weltmaß: unbekannt.

---

## 4. Attacks, Fusionen & Boni

**20 Basis-Attacks und 28 Fusionen** vollständig in `data/attacks.json` [BELEGT Q6, Q7]. Attacks haben **keine eigenen Level** [ABGELEITET: weder Formeln noch Skills-Seite kennen welche]; Stärke kommt aus Werten und Karten.

### 4.1 Basis-Attacks (% Damage nach Skills-Seite)

| Attack | Verhalten | % | Freischaltung |
|---|---|---|---|
| Projectile | schießt auf nächsten Gegner | 100 | Start |
| Aura | Schadenszone um die Figur | 20 | Start |
| Clone | Quadrat, prallt an Screen-Rändern ab | 250 | Start |
| Orbit | kreisendes Projektil | 100 | Start |
| Rapid Fire | Dauerfeuer auf nahe Gegner | 50 | Start |
| Breath / Tail / Wings | Kegel vorne / Zone hinten / Kegel seitlich | 100 / 120 / 120 | Start, nur als Karte |
| Tentacle | schwingt seitlich | 80 (Formelseite 100) | Boss T6 |
| Bounce / Sharp Shot | springt zwischen Gegnern / präzises Feuer | 100 / 65 | Boss T11 (Land / Sea) |
| Pulse / Fleet | Schockwelle mit Knockback / Dreieck-Staffeln | 100 / 220 | Boss T14 (Land / Sea) |
| Ring / Ray | Ring um die Figur / 4 diagonale Zonen | 150 / 50 | Boss T19 / T20 |
| Gravitation, Cosmic, Lightning, Stars, Alcoves | Zugfeld, Piercing-Orb, Kettenblitz, Sternregen, Schutz-Sechsecke | 15, 100, 130, 25, 0 | Boss T22–33 |

### 4.2 Fusionen
Voraussetzung: alle Zutaten im selben Run, teils zusätzlich ein Exploration-Bonus. Eine mögliche Fusion wird **immer zusätzlich** zu den normalen Karten angeboten [BELEGT Q5, Q7]. Alle 28 Rezepte mit Bonus-Bedingung stehen in `data/attacks.json`. Aus Start-Attacks baubar: Bastion (Breath+Tail+Wings, 150 %), Bar (Tail+Breath, rotierender Balken, 200 %), Burst (Orbit+Projectile, Bonus Damage, 150 %), Cross (Bar+Wings, Speed, 225 %), Laser (Rapid Fire+Bar, Damage), Citadel (Bastion+Aura, Size+Crit, 200 %).

### 4.3 Tier-Bonus-Karten [BELEGT Q5, Q8, S4]
- 3 Karten; 4. und 5. per Upgrade (Seite 20 / 40). Zusätzlich Fusion, falls möglich.
- Karten: neue Attack oder Stat. Normalwerte: Attack Speed +10 %, Size +10 % (Aura +5 %), Projectile Speed +90, Multishot +1, Damage +10 %, Crit +5 %, Crit Damage +20 %, Resilience +5 %, Life +10 %, XP +5 %.
- Rarity nur bei Stat-Karten, r = LCK / Level:

| Rarity | Gewicht | Faktor |
|---|---|---|
| Normal | 1000 | ×1 |
| Uncommon | 120·r | ×1,25 |
| Rare | 20 + 5·r² | ×1,5 |
| Epic | 4·r² | ×1,75 |
| Legendary | 2,5·r² | ×2 |

- **Reroll** und **Ban** sind gekaufte Upgrades (je 1×/Run pro Stufe; Reroll ab Seite 1).
- **Attack-Slots:** 6 Kreise im HUD (S4–S10), in S3 nur 5 [BELEGT]. Wie sich die Zahl freischaltet, ist unbekannt. Endergy Seite 150: "Fusion Slot" (hält eine Attack, ohne zu feuern) [BELEGT Q8].

### 4.4 Widersprüche im Wiki
13 Damage-Werte weichen zwischen Skills (20.11.) und Formeln (14.11., v1.5.5) ab: Tentacle, Cosmic, Lightning, Radiation, Barrage Fire, Cosmic Nova, Astral Clone, Lightning Rod, Storm, Laser, Shooting Star, Volley, Constellation. Beide Werte stehen in `attacks.json`. Empfehlung: Skills-Werte (neuer) [ANNAHME]. Matrix-Werte weichen zwischen den Seiten "Entity" und "Matrix" ab (z. B. Universe +22 vs. +11). Die Store-Angabe "20 tiers" meint Reality 0; das Spiel geht bis Tier 34. Die Seite "Attack Tier List" ist zur Löschung markiert und leer.

---

## 5. Meta-Progression [BELEGT Q4, Q5, Q8–Q11]

| System | Inhalt |
|---|---|
| Matter | pro Kill; Shop im und zwischen Runs; geht beim Exit verloren |
| Endergy | Boss: Tier × (1+Endergy %) × 2^Reality; Duplikat-Drops; Quests; bleibt dauerhaft |
| Endergy-Menü | 200 Seiten, nächste Seite nach Ausgabe der halben Vorgängerseite; danach endlos +5 % Damage / +10 % Crit Damage / +10 % Life. Upgrades in `data/endergy_upgrades.json` |
| Gear | Slots Matrix, Core, Heart, 8 Elements [BELEGT S6]; 2–3 Sets. 24 Matrix-, 13 Core-, 15 Heart-, 59 Element-Zeilen in `data/items.json` |
| Reality | Exit: Items und Matter weg; ×2 Matter/Endergy, ×1,5 XP, Gegner stärker. Gegner HP/DMG je Reality 0–4: ×1/1, 2/2, 6/5, 18/9, 64/14 |
| Endgame | Hell (bis 100), Last/Final/Ultimate Stand → Absolute, Meta Coins, Ascension, Leagues, Daily/Weekly Quests, Weekly Speedrun (1.6.2) |

---

## 6. Art-Style (gemessen)

Messbasis: Play-Screenshots 738 × 1600 (JPEG; Farben ±4). **W = Screen-Breite.**

| Bild | Datei in `ref_check/` | Inhalt |
|---|---|---|
| S3 | shot3 | Tier 6, Run-HUD |
| S4 | shot4 | Level-Up |
| S5 | shot5 | Boss Tier 8 |
| S6 | shot6 | Entity-Menü |
| S7 | shot7 | Tier 15 |
| S8 | shot8 | Tier 24 |
| S9 | shot9 | Tier 25 |
| S10 | shot10 | Tier 28 |

### 6.1 Palette [alle BELEGT]

| Rolle | Hex | Bild |
|---|---|---|
| Akzent-Gelb in-game (Figur, Orbs, Balken) | `#F7D358` | S3, S9 |
| Marken-Gelb (Feature-Grafik, Wiki-Theme) | ca. `#FCD434` / `#FED132` | shot12, Q8 |
| Weiß (Orb-Rand) | `#FFFFFF` | S3 |
| Halo innen → außen | `#DDC772` → `#CABB90` → `#C2B99C` | S3 |
| Hintergrund Tier 6 (Wolken) | `#949494`–`#A4A4A4`, Lichtstellen bis `#E4E4E4` | S3 |
| Hintergrund Tier 8 (Boss) | `#9C9C9C`–`#CCCCCC` | S5 |
| Hintergrund Tier 15 (fast flach) | `#BABABA` | S7 |
| Hintergrund Space (Tier 24+) | `#040404`–`#141414`, Nebel bis `#6D6D6D` | S8, S10 |
| Gegner dunkel / Pupille | `#434343` / `#040404` | S3 |
| Gegner hell (halbtransparent) | `#CCCCCC`–`#DCDCDC`, Kern `#FCFCFC` | S3 |
| Ring-Attack / Kegel (transparentes Gelb) | `#D7BE61` / `#C2B57E`–`#D0C38E` | S5 |
| Kegel auf Schwarz | `#312B15` | S9 |
| HUD-Panel / Balken-Track | `#3C3C3C` (transluzent) / `#4C4C4C` | S3 |
| Menü-Hintergrund / Karte | `#000000` / `#222222` | S6 |
| Level-Up-Overlay-Fläche / Karte / Button | `#272727` / `#272727` / `#393939` | S4 |

Halo-Deckkraft (aus den Mischfarben, [ABGELEITET]): ca. 0,65 → 0,3 → 0,15 nach außen.

### 6.2 Maße [BELEGT S3, S5; in % von W]

| Objekt | px | % W |
|---|---|---|
| Spielfigur, Kernscheibe (Ø) | 74 | **10,0** |
| Halo-Ringe (Radien ca. 50/63/75/88) | bis Ø 176 | bis 24 |
| Großer Orb inkl. weißem Rand (Ø) | 48 | 6,5 |
| Orbit-Radius | 173 | 23 |
| Kleines Projektil (Ø) | 18 | 2,4 |
| Ring-Attack Außen-Ø / Strichstärke | 662 / 24 | 90 / 3,3 |
| Ray-Kegel Radius | ca. 272 | 37 |
| Molekül-Gegner (Tier 5) | ca. 60 | 8 |
| Boss Tier 8 | ca. 250×230 | 34 |
| Gegner-HP-Balken | 80×9 | 11 × 1,2 |
| Radar-Pfeil | ca. 22 | 3 |

**Die Figur wird nicht größer.** Ihr Kernradius ist in Tier 6, 15, 24, 25 und 28 gleich (37 ± 2 px) [BELEGT S3, S7–S10]. Wachstum entsteht durch den **Maßstabswechsel der Gegner und des Hintergrunds** (Quarks → Galaxien) [ABGELEITET]. Attacks wachsen sichtbar mit Size (S9, S10).

### 6.3 Look
- Reine Draufsicht, kein Horizont, keine Arena-Grenze sichtbar; Feld wirkt endlos [BELEGT S3–S10].
- Flache Formen ohne Licht und Schlagschatten; Tiefe nur über Transparenz und weiche Glows [BELEGT].
- Outlines nur punktuell: weißer Rand an Orbs, schwarzer an Pfeilen und Zahlen; Gegner meist ohne [BELEGT].
- Figur: gelbe Scheibe ohne Gesicht [BELEGT S3]. Keine Humanoiden-Proportionen.
- Gegner: aus Kreisen und einfachen Formen in Grau/Schwarz/Weiß, einige gelb. T1–2 kleine Sechsecke, Dreiecke, Punkte (S4); T5 Kugel-Cluster (S3); T7–8 Kapseln, Stachelpunkte, Blobs (S5); T15 kleine Ringe und Satelliten (S7); T24 Punkt-Linien-Figuren, Dreiecks-Staffeln (S8); T28 Spiralen (S10) [BELEGT].
- Feedback: Damage-Zahlen mit dunkler Outline, steigen/verblassen, groß in Gelb; "+N LEVEL"-Text stapelt sich neben Lv.; Matter-Zuwachs als "+…" unter dem Wert [BELEGT S3, S8]. Treffer-Flash, Todesanimation, Tier-Übergang: in Standbildern nicht erkennbar.

---

## 7. UI (gemessen, Canvas 738 × 1600)

**Schrift:** sieht aus wie **Open Sans SemiBold** (Standardschrift der Godot-Engine) [ABGELEITET: Buchstabenformen in S4/S6]. Freie Alternative identisch: Open Sans (OFL), Fallback Noto Sans.

### Run-HUD (S3, S5)
| Element | Position / Größe (px) |
|---|---|
| Labels "Tier N" (links) und "Reality N" (rechts), gelb mit Outline | y ≈ 62 |
| Fortschrittsbalken | x 13–724 (96 % W), y 77–93. Zeigt Tier-Kills, beim Boss dessen HP [ABGELEITET: es gibt keinen XP-Balken] |
| "Lv. 1296" | links, y ≈ 128, ca. 34 px |
| Tabs ENDERGY (aktiv gelb) / MATTER / ENTITY | 106×49, x 391 / 504 / 618, y 101–150, Radius ≈ 6 |
| 2 Gegner-Info-Panels (Icon, "Lv. Name", "HP DMG") | je 347 px breit, x 13 / 376, ab y 156, 61 px pro Zeile, Radius ≈ 8 |
| Boss-Zeile | gelber 3-px-Rahmen |
| DASH- bzw. Hold-Balken | 137×30, zentriert, y 882–912 (unter der Figur) |
| SET 1 / SET 2 | 94×35, y 1332–1367, aktiv mit gelbem Rahmen |
| Attack-Slots | Kreise Ø 60, Raster 67,5, Mitte y 1417 |
| Freeze (links) / Hold (rechts) | Kreise Ø 80, Mitten (60, 1409) / (678, 1409), gelber Rand |
| HP-Balken mit "aktuell / max" | x 13–724, y 1458–1488, Radius ≈ 5 |
| Matter (weiß) / Endergy (gelb) | y ≈ 1503, ca. 30 px |
| ATK · HP · DEF · LCK | y ≈ 1540, ca. 24 px, zentriert |

### Level-Up (S4)
Abdunkelndes Overlay über dem pausierten Spiel. "YOU ARE GROWING!" gelb, ca. 34 px, y 525. "Choose a bonus" weiß, y 586. 3 Karten untereinander: x 150–588 (59 % W), Höhe ≈ 98, y 624 / 743 / 864, Radius ≈ 12. Titel links (Attack-Titel gelb, mit Icon), darunter Beschreibung. "Reroll (N)": 192×49, zentriert, y 985. Attack-Slots und SET bleiben unten sichtbar.

### Entity-Menü (S6)
Schwarz. Tabs oben links, Matter/Endergy oben rechts. Stat-Panel (ATK/HP/DEF/LCK groß, darunter A.SPD, CRIT, C.DMG, DMG %, RES, LIFE, LEECH, MVT, PROJ, SIZE, XP). SET-Umschalter. Karten Matrix, Core, Heart (volle Breite), Elements 2 Spalten × 4, gelbe 3-px-Rahmen, Radius ≈ 12. "Return" unten rechts, darunter Nav-Leiste mit 5 Icons.

Pause-, Game-Over- und Titel-Screen: nicht gesehen.

---

## 8. Übertragung in 3D (2D-Vorlage → Kunde will 3D)

Alles in diesem Abschnitt ist [ANNAHME].

- **Kamera:** `OrthographicCamera` senkrecht von oben (Vorlagentreue). Optional 75° Neigung, damit Volumen lesbar wird. Kein Zoom pro Tier. Hochformat: sichtbare Breite = 10 × Figuren-Ø (1 m → 10 m). Desktop: sichtbare Höhe ca. 17 m.
- **Shading:** `MeshBasicMaterial` bzw. unlit Vertex-Colors; keine Lichter, keine Shadow Maps. Volumen durch zwei Grautöne pro Modell. Glows als additive/transparente Ring-Meshes, Attack-Zonen als flache transparente Meshes knapp über dem Boden.
- **Palette:** gleiche Stimmung wie 6.1 (Graustufen + warmes Gelb).
- **Eigene Spielfigur:** leuchtender gelber Kern mit eigener Form, z. B. facettierter Ikosaeder mit rotierendem Fragment-Ring, klar unterscheidbar von der Scheibe mit Halo-Ringen der Vorlage.
- **Wachstum:** wie in der Vorlage primär über Maßstabswechsel (Tier-Übergang: alte Gegner schrumpfen, Hintergrund zoomt kurz). Der Kunden-Auftrag nennt Wachstumsstufen/Transformationen: falls gewünscht, pro Tier-Band eine Formänderung bei gleicher Screen-Größe.
- **Gegner-Familien (eigene Modelle, instanzierbar):** Partikel = Polyeder und Punkte; Cluster = verbundene Kugeln; Organisch = Kapseln, Stachelkugeln, Blobs; später je Band eine eigene Familie. Wert-Code wie Vorlage: Grau/Weiß/Schwarz, Gelb = trägt Drop oder besonders.
- **Eigene Tier-Themen:** eigene Maßstabs-Reise entwerfen (z. B. Sandkorn-Welt → Landschaft → Himmel → Sterne); nicht die Gegner-Liste der Vorlage nachmodellieren.
- **Hintergrund pro Band:** Noise-Shader, weltfest scrollend. Band A: Grauwolken `#949494`–`#A4A4A4`. Band B: helleres, ruhigeres `#BABABA`. Band C: `#0C0C0C` mit Nebel und Lichtpunkten. Grenze B→C in der Vorlage zwischen Tier 16 und 23.
- **Arena:** endlos, keine Mauern. Deko-Props sind nicht vorlagentreu; höchstens flache Parallax-Elemente.

---

## 9. Vorschlag Umfang v1

**Tiers 1–6, Mid-Boss bei Tier 2, Endboss bei Tier 6, dann Sieg/Restart.** Kills 20 / 35 / 50 / 50 / 50 / 50 wie Vorlage.

| Kunden-Rolle | Umsetzung | Referenzwerte |
|---|---|---|
| Swarm | niedrigstes Level aus Tier-Pool | z. B. Quark, Proton, Hydrogen |
| Schnell | **keine belegte Entsprechung**; eigener Typ: Speed ×2, HP ×0,7 [ANNAHME] | HP/DMG des zweiten Typs im Tier |
| Tank | höchstes Level im Tier | Lithium, Iron, Ozone |
| Boss | Tier 2 und 6, Formeln aus 2.2 | Alpha Particle, DNA |

- **Attacks:** Projectile, Orbit, Aura als Start-Wahl; Breath, Tail, Wings als Karten.
- **Fusionen:** Burst, Bar, Bastion.
- **Karten:** 3, Rarity wie 4.3, 1 Reroll (ohne Meta-System gratis, [ANNAHME]).
- **Extras:** Dash, je 1× Freeze und Hold, Exploration-Orbs, Enrage.
- **Loop:** Start-Wahl → Kämpfen → Tier-Karte → Boss → Game Over / Sieg → Restart. Bestwert in `localStorage`.
- **Heil-Items, Magnete, Truhen, XP-Gems:** weglassen, da in der Vorlage nicht vorhanden. Wenn die Blender-Aufträge "Loot-Drops" verlangen: Exploration-Orbs und Item-Drop modellieren.
- **Balancing-Warnung** [ABGELEITET, grobe Überschlagsrechnung]: Die Vorlage ist ein Incremental; Boss Tier 6 (534k HP) ist ohne Gear und Endergy vermutlich kaum vor dem Enrage zu schaffen. Einen Config-Faktor für Gegner-HP/DMG vorsehen und im Test einstellen.
- **Config:** alle Zahlen in eine Datei; unbekannte Startwerte [ANNAHME]: Spieler-Speed 4 m/s, Swarm 2, Schnell 3,5, Tank 1,2, Boss 1,5 m/s, Kontakt-Treffer alle 0,5 s, Dash 3 m mit 3 s Cooldown, Gegner-Pfade direkt zum Spieler.

---

## 10. Offene Punkte

1. Nicht dokumentiert: Steuerungs-Schema, Gegner-/Spieler-Speed, Attack-Cooldowns (außer Projectile), Attack-Reichweiten und Kegelwinkel, Boss-Muster, Dash-Werte, Trefferintervall, Spawn-Gewichte, Slot-Freischaltung, Anzahl Start-Attacks zur Wahl.
2. Nicht gesehen: Bewegtbild (Treffer-Flash, Tod, Tier-Übergang), Pause-, Game-Over-, Titel-Screen, Tiers 1–5 ohne Overlay, Sound.
3. Wiki beschreibt 1.5.5, Store 1.6.2 (u. a. Dark Mode neu, nicht gesehen).
4. Wiki-Widersprüche siehe 4.4 und 2.2 (`earlyF`).
5. Mit dem Kunden zu klären: Ist dieses Spiel gemeint, und sollen trotz der Vorlage sichtbare Wachstumsstufen kommen?

**Netzwerk:** `apps.apple.com`, `itunes.apple.com` und YouTube sind gesperrt und wurden nicht umgangen. Wiki-HTML (Bot-Check) wurde nicht abgerufen, nur die öffentliche API (alle 344 Seiten, keine Ablehnung).

---

## 11. Quellen

Selbst geöffnet:
- Q1 https://play.google.com/store/apps/details?id=com.Atopia.studio.Grow (HTML-Kopie und Screenshots S3–S10 in `ref_check/`)
- Q2 https://atopia.studio/grow/
- Q3 https://www.incrementaldb.com/game/grow-incremental-survivor
- Q4–Q13: `https://grow-incremental.fandom.com/wiki/…` über `api.php`: Q4 Currencies/Reality/Endergy · Q5 Formulas · Q6 Skills · Q7 Attacks · Q8 Endergy_Pages · Q9 FAQs · Q10 Reality/Guides · Q11 Entity/Matrix · Q12 Stats · Q13 Bestiary

Nur [SUCHTREFFER]: apps.apple.com (App-ID 6774343602), Store-Seiten der verworfenen Kandidaten.

Dateien in `data/`: `enemies.json`, `attacks.json`, `tiers_and_rules.json`, `endergy_upgrades.json`, `items.json`.
