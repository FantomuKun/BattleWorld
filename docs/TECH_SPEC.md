# Technische Spezifikation

Begründungen, Messwerte und getestete Snippets: `docs/research/02-technik-pipeline.md` (Abschnitt 11 geht den Abschnitten 5–6 vor). Inhaltliche Regeln: `docs/GDD.md`.

## 1. Stack
Blender 5.2.6 LTS (`/usr/local/bin/blender`) · `three@0.188.0` exakt gepinnt, `WebGLRenderer` · `vite@8.4.5` · Vanilla JS, ES-Module · Unit-Tests mit `node --test` · E2E mit vorinstalliertem Playwright. Keine weiteren Laufzeit-Abhängigkeiten.

Skripte: `npm run dev` · `build` · `preview` · `test` (Unit) · `test:e2e` · `balance` (Headless-Simulation).

## 2. Ordner und Eigentum
Jede Datei hat genau einen Eigentümer. Fremde Dateien nur lesen; Änderungswünsche gehen an den Lead.

```text
index.html, package.json, vite.config.js, src/main.js, src/game.js      G1
src/core/       bus.js, rng.js, pools.js, spatialGrid.js                G1
src/config/     game.js (G1), progression.js (G2)
src/data/       *.json, generiert durch tools/docs/build_specs.py       Lead
src/engine/     renderer.js, loop.js, input.js, camera.js, shading.js, stats.js, testHook.js   G1
src/engine/     assets.js, placeholders.js, modelParts.js                G2
src/systems/    director.js, horde.js, combat.js, attacks/*, bosses.js, transition.js   G1
src/entities/   playerView.js, hordeView.js, attackView.js, bossView.js, arenaView.js, background.js,
                instanced.js, zones.js, worlds.js                       G1
src/progression/ stats.js, xp.js, cards.js, loot.js, meta.js, save.js, data/*.js   G2
src/fx/         damageNumbers.js, hpBars.js, particles.js, pickupsView.js   G2
src/ui/         *.js (inkl. portraits.js), *.css, strings.js; public Fonts unter assets/fonts/    G2
style.css       G2          dev/        eigene Testseiten: dev/g1/, dev/g2/
tests/g1, tests/g2 (gemeinsamer Browser-Starter: tests/g2/browser.mjs)          tools/sim/ (G1)
tools/blender/assets/blender1|blender2, assets/models/*.glb             Blender-Agents
tools/blender/lib_asset.py, render_preview.py, tools/qa/, docs/         Lead
```

**Trennung:** kein Inline-CSS und kein Inline-JS im HTML, CSS nur per `<link>`. `el.style.transform` und CSS-Variablen per JS sind erlaubt.
**Schichten:** `core`, `config`, `systems`, `progression` und `game.js` importieren weder three.js noch DOM. Sie laufen in Node.

## 3. Verträge zwischen G1 und G2

### 3.1 Spielkern (`src/game.js`, G1)
```js
createGame({ meta, bus, rng }) -> {
  run,                         // Zustand, siehe 3.2
  start(attackId), step(dt, input), pause(), resume(),
  chooseCard(index), reroll(), useFreeze(), useHold(), abandon(),
}
```
`step` ruft pro 60-Hz-Schritt: Eingabe → Director → Horde → Attacken/Combat → Bosse → `loot.step(run, dt, bus, rng)` → Endeprüfung.

### 3.2 Run-Zustand (G1 legt an, Schreibrecht in Klammern)
```js
run = {
  phase,            // 'idle'|'playing'|'choice'|'transition'|'over'|'victory'  (G1)
  paused, time, tier, path, kills, killTarget, tierTime, enrage, boss,          // (G1)
  player: { x, z, dirX, dirZ, hp, dashCd, invuln, form },                        // (G1; heal via combat.heal)
  level, xp, xpNext, matter, endergyEarned,                                      // (G2)
  stats,            // Ergebnis von computeStats (G2)
  attacks,          // [{ id }], max. 6 (G2 über cards.apply)
  runBonuses,       // Summe aus Karten und Orbs; bigOrbs: Set der großen Orb-Boni (G2)
  choice,           // null | { source:'tier'|'chest', cards, rerolls } (G2 füllt, G1 schaltet phase)
  charges: { freeze, hold, secondChance },                                       // (G1, Start aus meta)
  enemies,          // SoA-Pool: n, x, z, px, pz, hp, maxHp, dmg, type, level, flash, lastHit, id (G1)
  shots, pickups,   // SoA-Pools (G1 bzw. G2)
}
```
`stats = { atk, maxHp, def, lck, crit, critDmg, dmg, atkSpeed, resilience, projectiles, size, moveSpeed, xpGain, leech, projSpeed, pickupRadius }`; Prozentwerte als Faktor (1 = 100 %), `crit`/`resilience`/`leech` als Anteil 0–1,5.

### 3.3 Funktionen von G2, die G1 aufruft
```js
computeStats(run, meta) -> run.stats            // in-place, bei jeder Änderung
xp.addKill(run, meta, enemyTypeId, isBoss, bus)
cards.open(run, meta, source, rng)              // füllt run.choice
cards.apply(run, meta, card, bus)
loot.onKill(run, enemyIndex, rng), loot.step(run, dt, bus, rng)
meta.load() / meta.commitRun(run) / meta.save()
```
Bis G2 liefert, nutzt G1 einfache Stubs in `dev/g1/stubs.js`, nicht in `src/`. Umgekehrt nutzt G2 `dev/g2/fakeRun.js`.

### 3.3a Ergänzungen (bestätigt)
1. `initRun(run, meta, startAttackId)` aus `src/progression/index.js` füllt alle G2-Felder. G1 ruft es einmal in `start()`. Der Index exportiert auch alle Funktionen aus 3.3.
2. `run.enemies.type[i]` ist der Index in `src/data/enemies.json`. `enemyTypeId` akzeptiert Index oder String-ID.
3. `loot.onKill` **vor** dem swap-remove aufrufen. Boss: `enemyIndex = -1`, Daten aus `run.boss = { typeId, x, z, hp, maxHp }`.
4. Nach `loot.step`: `if (run.statsDirty) computeStats(run, meta)`. `computeStats` löscht das Flag. Steigt `maxHp`, steigt `hp` um dieselbe Differenz (G1).
5. `pickup`-Arten: `xp`, `heal`, `magnet`, `chest`, `orbSmall`, `orbBig`, `gear`. G1 reagiert auf `heal` (→ `combat.heal`) und `chest`.
6. **Truhen öffnen nie mitten im Schritt:** Der Handler zählt nur `pendingChests` hoch. Am Ende von `step` öffnet G1 höchstens eine Auswahl. Reihenfolge: Tier-Karte vor Truhe, keine Truhe während `transition`, `over` oder `victory`; offene Truhen bleiben vorgemerkt.
7. `cards.reroll(run, meta, rng) -> bool`.
8. `createMeta({ storage })` mit `load`, `save`, `commitRun`, `startCharges()`, `hasDash()`, `startAttacks()`. In Node `storage: null`. `commitRun` ist pro Run idempotent und läuft bei Tod, Sieg und Abbruch.
9. Welt → Bildschirm: Spieler immer in der Bildmitte. Wegen der 75°-Neigung ist die Vertikale um `sin(75°) = 0,966` gestaucht; `camera.js` exportiert `pixelsPerMetre`, G2 rechnet damit.
10. `endergyPriceMul` in `src/config/progression.js`, Startwert **0,1** [S]. Referenzpreise bleiben in den Daten unverändert. Endgültiger Wert nach G1-11.

### 3.3b Ergänzungen von G1 (bestätigt)
1. `rng()` liefert [0,1); dazu `rng.next()`, `rng.range(a,b)`, `rng.int(n)`.
2. `typeId` in Events ist der numerische Index in `src/data/enemies.json`.
3. Der Boss belegt auch einen Platz in `run.enemies`, Index in `run.boss.index`. Der Index muss bei jedem swap-remove nachgeführt werden. HP-Balken und Gegnerzählung überspringen ihn; Freeze und Übergangs-Ghosts behandeln ihn gesondert. `loot.onKill` erhält beim Boss weiter `-1`.
4. `index.html`: `#game` (Canvas), `#joy`/`#knob`, `#ui`. Canvas- und Joystick-CSS in `src/engine/engine.css` (G1).
5. `game.requestDash()`, `game.setView(halfW, halfH)`. Dash-Balken: `run.player.dashCd`, `run.dashReady`.
6. `createGame({ ..., deps })`: `deps` nur für Tests, Standard ist `src/progression/index.js`.
7. Vite mit `appType: 'mpa'`: fehlende Dateien antworten mit 404.

### 3.3c Optionen und Verdrahtung (bestätigt)
1. Event `options` beim Start und bei jeder Änderung: `{ reduceFx, quality: 'low'|'medium'|'high', volume, muted }`. G1 setzt den Pixel-Ratio-Cap auf 1,0 / 1,25 / 1,5 und beachtet `reduceFx` beim Tier-Übergang.
2. `main.js`:
   `const pre = createPreloader(root); await assets.preload(pre.progress); pre.done(); const ui = createUi(root, game, bus, meta); const fx = createFx(scene, assets, bus);`
   Pro Frame `fx.sync(game.run, alpha); ui.sync(game.run, alpha);`. Schriften vor dem Zahlen-Atlas laden (`document.fonts.load`).
3. Tasten: UI behandelt Esc, 1–9, Q, E. `input.js` behandelt Bewegung und Leertaste.
4. Bei offenem Menü stoppt die UI nur **`keydown`**, nie `keyup`. Zusätzlich leert `input.js` alle Tasten und den Joystick, sobald `phase !== 'playing'` oder pausiert ist. Sonst läuft die Figur nach der Kartenwahl von allein weiter.

### 3.4 Event-Bus (`src/core/bus.js`)
`bus.on(type, fn) -> off`, `bus.emit(type, payload)`. Payloads sind wiederverwendete Objekte, Empfänger dürfen sie nicht speichern.

| Event | Payload | Event | Payload |
|---|---|---|---|
| `hit` | x, z, amount, crit, enemyIndex | `tierUp` | tier, formChanged |
| `kill` | x, z, typeId, level, isBoss | `bossSpawn` / `bossDead` | typeId, x, z |
| `playerHit` | amount, hp | `telegraph` | pattern, x, z, dirX, dirZ, duration |
| `heal` | amount | `pickup` | kind, value, x, z |
| `levelUp` | level, gained | `choiceOpen` / `choiceClosed` | source |
| `attackFx` | attackId, x, z, dirX, dirZ, radius, angle, duration | `gameOver` / `victory` | – |

### 3.5 Assets (`src/engine/assets.js`, G2)
```js
await assets.preload(onProgress)                // lädt alle Einträge aus src/data/assets.json
assets.get(id) -> { body, shell, base, lid }    // BufferGeometry oder null
```
Fehlt eine Datei, liefert `get` eine Platzhalter-Primitive in Sollgröße und `assets.missing` listet die ID. In Phase 2 ist das der Normalfall und kein Fehler in der Konsole.

### 3.6 Views
Jede View: `create(scene, assets)` → `{ sync(run, alpha), dispose() }`. `main.js` verdrahtet alles, G2 exportiert `createUi(root, game, bus, meta)` und `createFx(scene, assets, bus)`.

## 4. Rendering
- Orthografische Kamera, 75° Neigung, `NoToneMapping`, Pixel-Ratio-Cap 1,5, `ShaderMaterial` aus 11.1 (Rim Shade, `uShade` 0,5; heller Rand ab T17).
- Transparenz und `renderOrder` nach der Tabelle in 11.2. `FrontSide`, `depthWrite:false`, Kerne opak. Deckkraft der `shell`: 0,45 bei Pickups und Props, 0,55 bei Gegnern und Bossen.
- Ein `InstancedMesh` je Gegnertyp und Objekt (`body`, `shell`), Kapazität 500, `frustumCulled=false`, `aFlash` als Instanz-Attribut. Nur aktive Typen in der Szene.
- Animation im Vertex-Shader (Wobble, Puls, Rotation). **Kein Skinning in v1**, auch nicht bei Spieler und Bossen.
- Hintergrund, HP-Balken, Damage Numbers, Übergang: Ansätze aus 11.3–11.5.

## 5. Simulation
60 Hz fest mit Interpolation, Pause bei `document.hidden`. Grid-Zelle 1,2 m. Separation nach 11.6 (Kontaktring, 5 Iterationen über eine einmal je Schritt gebaute Paarliste) mit Radius je Typ. HP und Schaden in `Float64Array`. Zufall nur über `rng` (seedbar). Keine Allokation in `step` und `sync`. Das Menü ruft nach jeder Änderung der Ausrüstung im laufenden Run `game.gearChanged()` auf (Lebensanteil bleibt gleich, GDD 5.3).

## 6. Blender-Pipeline
- Aufruf: `blender --background --python-exit-code 1 --python tools/blender/assets/<owner>/<id>.py`
- **Ein Skript je Asset**, Dateiname = ID. Gemeinsame Bausteine in `tools/blender/assets/<owner>/_shared.py`.
- Das Skript speichert `tools/blender/out/<id>.blend` und exportiert `assets/models/<id>.glb`. Pfade relativ zur Skriptdatei.
- Mesh-Objekte `body` und optional `shell` (durchscheinend, genau eine Farbe). Truhe: `base` und `lid`.
- Alle Farben exakt aus der Modell-Palette: `#F7D358 #FFE68A #C9A63A #FFFFFF #DCDCDC #8C8C8C #434343 #0A0A0A`.
- Prüfung: `python3 tools/qa/check_assets.py --owner <owner>` muss ohne FAIL laufen.
- `build_all.py` je Owner baut alles neu und bricht beim ersten Fehler mit Exit ≠ 0 ab.

## 7. Budgets und QA
| Messung (Container, CPU ×4 gedrosselt) | Grenze |
|---|---|
| n=500: `sim + sync` p95 / `submit` p95 | 4 ms / 4 ms; Boss-Szene mit 6 Fusionen: sim + sync 4,4 ms (Lead-Entscheid) |
| Draw Calls / Triangles | 60 / 500 000 |
| Allokation pro Frame, n=500 | 5 KiB nach dem Aufwärmen in den drei Messszenen (Dauerlast in T20: gemessen 4,0–6,7, vom Lead akzeptiert); 64 KiB im Mittel der ersten 120 Frames eines frischen Runs (V8 legt Zahlen als Objekte an, bis die Schleifen übersetzt sind) |
| Speicherpausen in 60 s | höchstens 4 von 3600 Bildern verloren (Arbeit + Pause > 16,7 ms; ohne die Zeichenarbeit des Browsers) |
| Geometrien, Texturen, Programme nach 10 Restarts | unverändert |
| Konsole | 0 Fehler, 0× 404 |

`?bench` und `window.__test` (nur Dev/Test) nach Abschnitt 8 des Technikberichts. Die 60 FPS sind hier nicht messbar und müssen auf echter Hardware geprüft werden (`?stats`). Messfenster der Allokation beginnen direkt nach einer erzwungenen Bereinigung, sonst bleibt freigegebener Müll unsichtbar; eine Gegenprobe mit bekannter Menge läuft im Test mit.

## 8. Zusammenarbeit
Agents committen und pushen nicht, das macht der Lead nach der Abnahme. `npm install` nur durch G1. Experimente im Scratchpad. Blockiert dich eine fremde Datei, melde es, statt sie zu ändern.
