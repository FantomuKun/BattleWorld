# BattleWorld

3D-Horden-Survival im Browser: Du startest als Teilchen, besiegst Gegnerwellen und wächst über 20 Tiers bis zur Sonne. Gebaut mit Three.js und eigenen Low-Poly-Modellen aus Blender.

## Starten

Benötigt wird Node.js ab 22.12 (oder 20.19).

```bash
npm install
npm run dev        # Entwicklungsserver, Adresse steht im Terminal (meist http://localhost:5173)
```

`index.html` lässt sich **nicht per Doppelklick** öffnen: Browser laden ES-Module und Modelle nur über einen Webserver.

```bash
npm run build      # fertige Dateien nach dist/
npm run preview    # dist/ lokal ansehen
```

`dist/` läuft auf jedem statischen Webserver, auch in einem Unterordner.

## Steuerung

| Aktion | Tastatur und Maus | Touch |
|---|---|---|
| Bewegen | WASD, Pfeiltasten oder mit der Maus ziehen | Finger auflegen und ziehen |
| Dash (nach dem ersten Boss-Sieg) | Leertaste | zweiter Finger |
| Frost / Halten | Q / E | Knöpfe |
| Karte wählen | 1–9 oder Klick | Tippen |
| Pause | Esc | Pause-Knopf |

Angriffe laufen automatisch. Der Fortschritt liegt im `localStorage` des Browsers.

## Tests

```bash
npm test                    # Unit-Tests in Node, ohne Browser
npm run test:e2e            # Browser-Test samt Messung, dauert einige Minuten
npm run test:full           # ganze Runs im Browser bis zum Sieg und bis zum Game Over, etwa 12 Minuten
npm run test:load           # Speicherpausen und Dauerlast in Tier 20, etwa 40 Minuten
npm run balance -- --profiles 12 --runs 50     # Balance-Simulation mit einem Bot
```

Die Browser-Tests brauchen Playwright mit Chromium (`npm install -g playwright && npx playwright install chromium`). Sie starten ihren Server selbst. Optionen: `--only <Teil des Namens>`, `--port <n>`, dazu `--no-bench` (e2e), `--seed <n>` und `--shots <Ordner>` (full), `--minutes <n>` (load).

`?stats` an der Adresse zeigt Bildrate, Rechenzeiten und Draw Calls, `?seed=7` macht den Zufall wiederholbar.

## Ordner

| Pfad | Inhalt |
|---|---|
| `src/game.js`, `src/systems/`, `src/core/` | Spielkern ohne Three.js und DOM, läuft auch in Node |
| `src/config/` | alle Stellschrauben: Kampf, Tiers, Bosse, Fortschritt |
| `src/data/` | Gegner, Attacken und Modell-Liste |
| `src/progression/` | Level, Karten, Beute, Läden, Spielstand |
| `src/engine/` | Renderer, Kamera, Eingabe, Shader, Laden der Modelle |
| `src/entities/`, `src/fx/` | Darstellung von Spieler, Gegnern, Attacken, Arena und Effekten |
| `src/ui/`, `style.css` | Menüs und Anzeigen, Texte in `src/ui/strings.js` |
| `assets/` | fertige Modelle (`.glb`) und Schrift |
| `tools/` | Blender-Skripte, Prüfungen, Balance-Simulation |
| `docs/` | Spielkonzept, Technik, Funktionsliste, Recherche |

## Modelle neu bauen

Jedes Modell entsteht aus einem eigenen Python-Skript. Verwendet wurde Blender 5.2 LTS.

```bash
# ein Modell
blender --background --python-exit-code 1 --python tools/blender/assets/blender1/enemy_ant.py
# alle Modelle eines Ordners
python3 tools/blender/assets/blender1/build_all.py
# Ergebnis prüfen
python3 tools/qa/check_assets.py --owner blender1
```

Für den zweiten Ordner jeweils `blender2` einsetzen. Die Skripte überschreiben die Dateien in `assets/models/`.
