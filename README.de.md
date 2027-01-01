# Jellyfin Theme Switcher

[English](README.md) · **Deutsch**

Ein Jellyfin-Plugin zum Speichern von CSS-Themes und zum Wechseln in den Nutzereinstellungen, ohne jedes Mal das CSS im Dashboard auszutauschen.

![Theme-Auswahl in den Jellyfin-Einstellungen](docs/settings.jpg)

- **Wechseln per Klick.** Jeder Nutzer wählt sein Theme unter *Einstellungen > Themes*. Die Auswahl gilt für das ganze Konto.
- **Vom Admin bereitgestellt.** Themes, die du im Dashboard anlegst, stehen allen Nutzern zur Verfügung.
- **Eigene Themes.** Nutzer können private Themes speichern, die sonst niemand sieht.
- **Zusätze.** Farbvarianten und Erweiterungen schaltet jeder Nutzer selbst an und ab.
- **Vorschaubilder** kommen von der GitHub-Seite des Themes, oder du gibst selbst eins an.
- **CSS für alle Themes.** Wird immer zusätzlich geladen, zum Beispiel für dein eigenes Logo.
- **Sauberer Wechsel.** Das CSS aus dem Dashboard ist abgeschaltet, solange ein Theme aktiv ist. So mischt sich nichts.

Für Jellyfin 12, getestet mit 12.0 und 12.4. Die Oberfläche gibt es auf Deutsch und Englisch.

## Beispiel-Themes

Dieselbe Seite in neun Themes, jeweils mit diesem Plugin ausgewählt.

| **[Omafin Gruvbox](https://github.com/Paspke/omafin)** | **[Omafin Tokyo Night](https://github.com/Paspke/omafin)** |
|---|---|
| ![Omafin Gruvbox: Startseite](docs/themes/omafin-gruvbox.jpg) | ![Omafin Tokyo Night: Startseite](docs/themes/omafin-tokyo-night.jpg) |
| **[Glassly](https://github.com/Paspke/glassly)** | **[ElegantFin](https://github.com/lscambo13/ElegantFin)** |
| ![Glassly: Startseite](docs/themes/glassly.jpg) | ![ElegantFin: Startseite](docs/themes/elegantfin.jpg) |
| **[Abyss](https://github.com/AumGupta/abyss-jellyfin)** | **[Jellyfish](https://github.com/n00bcodr/Jellyfish)** |
| ![Abyss: Startseite](docs/themes/abyss.jpg) | ![Jellyfish: Startseite](docs/themes/jellyfish.jpg) |
| **[NeutralFin](https://github.com/KartoffelChipss/NeutralFin)** | **[Netflin](https://github.com/ahza-code/Netflin)** |
| ![NeutralFin: Startseite](docs/themes/neutralfin.jpg) | ![Netflin: Startseite](docs/themes/netflin.jpg) |
| **[Catppuccin Mocha](https://github.com/catppuccin/jellyfin)** | |
| ![Catppuccin Mocha: Startseite](docs/themes/catppuccin.jpg) | |

Die Import-Links dieser Themes, einzeln ins Plugin einzufügen:

```css
/* Omafin Gruvbox */
@import url("https://cdn.jsdelivr.net/gh/Paspke/omafin@v1.0.0/themes/gruvbox/omafin-gruvbox.css");

/* Omafin Tokyo Night */
@import url("https://cdn.jsdelivr.net/gh/Paspke/omafin@v1.0.0/themes/tokyo-night/omafin-tokyo-night.css");

/* Glassly */
@import url("https://cdn.jsdelivr.net/gh/Paspke/glassly@main/theme/glassly.css");

/* ElegantFin */
@import url("https://cdn.jsdelivr.net/gh/lscambo13/ElegantFin@main/Theme/ElegantFin-jellyfin-theme-build-latest-minified.css");

/* Abyss */
@import url("https://cdn.jsdelivr.net/gh/AumGupta/abyss-jellyfin@main/abyss.css");

/* Jellyfish */
@import url("https://cdn.jsdelivr.net/gh/n00bcodr/jellyfish@main/theme.css");

/* NeutralFin */
@import url("https://cdn.jsdelivr.net/gh/KartoffelChipss/NeutralFin@latest/theme/neutralfin-minified.css");

/* Netflin */
@import url("https://cdn.jsdelivr.net/gh/ahza-code/Netflin@latest/Theme/Netflin.min.css");

/* ElegantFin: Layout für Jellyfin 12 (Zusatz) */
@import url("https://cdn.jsdelivr.net/gh/mihaif7/elegantfin-jf12@main/Theme/ElegantFin-jf12-modern-latest.css");

/* Catppuccin Mocha: zwei Zeilen, beide einfügen */
@import url("https://jellyfin.catppuccin.com/theme.css");
@import url("https://jellyfin.catppuccin.com/catppuccin-mocha.css");
```

Die Themes gehören ihren Autoren. Weitere Varianten und Optionen stehen auf deren Seiten.

## Installation

**Von Hand**

1. `npm run build` ausführen (siehe [Entwicklung](#entwicklung)).
2. Den Ordner `dist/Theme Switcher_<Version>` in den Ordner `plugins` von Jellyfin kopieren. Im offiziellen Docker-Image ist das `/config/plugins`.
3. Jellyfin neu starten und die Seite im Browser neu laden.

**Über den Jellyfin-Katalog**

Das funktioniert, sobald dieses Repository öffentlich ist und eine erste [Version](#veröffentlichen) hat. Diese Adresse im Dashboard als Plugin-Repository hinzufügen, „Theme Switcher“ installieren und Jellyfin neu starten.

```
https://raw.githubusercontent.com/Paspke/jellyfin-theme-switcher/main/manifest.json
```

## Benutzung

**Als Admin:** *Dashboard > Themes* öffnen, *Theme hinzufügen* wählen und die `@import`-Zeile aus der Anleitung des Themes einfügen. Alle Nutzer können es sofort auswählen. Steht im Dashboard schon eigenes CSS, wird es mit einem Klick zum Theme.

![Themes im Dashboard](docs/dashboard.jpg)

**Als Nutzer:** *Einstellungen > Themes* öffnen und eins auswählen. *Theme hinzufügen* speichert ein Theme nur für dich.

<details>
<summary>Der Theme-Editor mit Zusätzen</summary>

![Theme-Editor](docs/editor.jpg)
</details>

## Gut zu wissen

- **Wo Themes wirken:** im Web-Client und in Apps, die ihn von deinem Server laden. Native Apps wie Android TV, Swiftfin oder Roku kennen kein CSS. Apps, die eine eigene Kopie des Web-Clients mitbringen, laden das Plugin nicht.
- **Reihenfolge beim Laden:** Import-Link, CSS des Themes, eingeschaltete Zusätze, CSS für alle Themes. Das Spätere gewinnt.
- **Anderes CSS:** Das CSS aus dem Dashboard und aus *Einstellungen > Anzeige* ist abgeschaltet, solange ein Theme aktiv ist. Gelöscht wird nichts.
- **Ohne Theme:** „Server-Standard“ zeigt das CSS aus dem Dashboard, „Jellyfin ohne Theme“ schaltet es ab. Steht im Dashboard kein CSS, gibt es nur „Jellyfin-Standard“.
- **Login-Seite:** zeigt das zuletzt auf dem Gerät benutzte Theme. Das CSS für alle Themes wird dort immer geladen und ist deshalb, wie das CSS aus dem Dashboard, ohne Anmeldung abrufbar.
- **Dashboard:** bleibt immer ohne Theme, wie in Jellyfin üblich.
- **Theme hat die Seite unbenutzbar gemacht?** `…/web/?theme=off` öffnen und ein anderes wählen.
- **Externe Dateien:** Themes und Vorschaubilder lädt der Browser direkt von der Quelle. Links zu GitHub-Dateien werden auf jsDelivr umgeschrieben, weil Browser CSS direkt von GitHub ablehnen. Automatische Vorschaubilder kommen nur von GitHub und jsDelivr.
- **Feste Version:** Links mit `@main` laden immer den neuesten Stand. Hat das Theme Versionen, erspart ein Link wie `@v1.0.0` deinen Nutzern Überraschungen.
- **Daten:** Alles liegt in `plugins/configurations/Jellyfin.Plugin.ThemeSwitcher.json`. Wer Zugriff auf den Server hat, kann dort auch private Themes lesen.
- **Technik:** Das Plugin ergänzt die `index.html` beim Ausliefern um ein Skript. Dateien von Jellyfin werden nicht verändert. Der Web-Client muss dafür von Jellyfin selbst ausgeliefert werden.

## Entwicklung

Voraussetzungen: Docker und Node.js. Das .NET-10-SDK ist optional.

```sh
npm ci && npx playwright install chromium
npm run build        # dist/theme-switcher_<Version>.zip
npm test             # startet Test-Server in Docker, andere Version: JELLYFIN_VERSION=12.0 npm test
npm run dev          # Test-Server zum Ausprobieren, Login: admin / test-password
npm run screenshots  # erstellt die Bilder in docs/ neu
npm run cover        # zeichnet docs/cover.png neu
```

`EXTRA_PLUGINS=<Ordner> npm test` testet das Zusammenspiel mit anderen Plugins.

### Veröffentlichen

`<Version>` in der `.csproj` setzen, committen und einen passenden Tag pushen:

```sh
git tag v1.2.1.0 && git push origin v1.2.1.0
```

Der Workflow *Release* testet, baut, veröffentlicht die ZIP-Datei und trägt die Version in `manifest.json` ein.

## Dank

Die Screenshots zeigen die [freien Filme der Blender Foundation](https://studio.blender.org/films/), lizenziert unter CC BY. Das Cover des Plugins nutzt Logos und Kachelbilder von Omafin und Glassly sowie die Schrift Figtree (OFL). Filmdaten und Bilder stammen von [TMDB](https://www.themoviedb.org).

## Lizenz

[GPL-3.0](LICENSE)
