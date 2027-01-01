# Jellyfin Theme Switcher

[English](README.md) · **Deutsch**

Ein Jellyfin-Plugin zum Speichern von CSS-Themes und zum Wechseln im Benutzermenü, ohne jedes Mal das CSS im Dashboard auszutauschen.

![Theme-Auswahl in Jellyfin](docs/settings.jpg)

- **Wechseln per Klick.** Jeder Nutzer wählt sein Theme im Menü hinter dem Profilbild unter *Themes*. Die Auswahl gilt für das ganze Konto.
- **Vom Admin bereitgestellt.** Themes, die du im Dashboard anlegst, stehen allen Nutzern zur Verfügung.
- **Eigene Themes.** Nutzer können private Themes speichern, die sonst niemand sieht.
- **Zusätze.** Farbvarianten und Erweiterungen schaltet jeder Nutzer selbst an und ab.
- **Vorschaubilder** kommen von der GitHub-Seite des Themes, oder du gibst selbst eins an.
- **CSS für alle Themes.** Wird immer zusätzlich geladen, zum Beispiel für dein eigenes Logo.
- **Sauberer Wechsel.** Das CSS aus dem Dashboard ist abgeschaltet, solange ein Theme aktiv ist. So mischt sich nichts.

Für Jellyfin 12, getestet mit 12.0 und 12.4. Die Oberfläche gibt es auf Deutsch und Englisch.

## Installation

**Über den Jellyfin-Katalog**

1. *Dashboard > Plugins > Repositories verwalten* öffnen und diese Adresse hinzufügen:

   ```
   https://raw.githubusercontent.com/Paspke/jellyfin-theme-switcher/main/manifest.json
   ```

2. „Theme Switcher“ in der Plugin-Liste installieren.
3. Jellyfin neu starten und die Seite im Browser neu laden.

**Von Hand**

1. Die ZIP-Datei der [neuesten Version](https://github.com/Paspke/jellyfin-theme-switcher/releases/latest) herunterladen.
2. In einen neuen Ordner `Theme Switcher` im Ordner `plugins` von Jellyfin entpacken. Im offiziellen Docker-Image ist das `/config/plugins`.
3. Jellyfin neu starten und die Seite im Browser neu laden.

## Benutzung

**Als Admin:** *Dashboard > Themes* öffnen, *Theme hinzufügen* wählen und die `@import`-Zeile aus der Anleitung des Themes einfügen. Alle Nutzer können es sofort auswählen. Steht im Dashboard schon eigenes CSS, wird es mit einem Klick zum Theme.

![Themes im Dashboard](docs/dashboard.jpg)

**Als Nutzer:** oben rechts auf das Profilbild klicken, *Themes* öffnen und eins auswählen. In der TV-Ansicht und den älteren Ansichten gibt es dieses Menü nicht, dort steht es unter *Einstellungen > Themes*. *Theme hinzufügen* speichert ein Theme nur für dich.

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

## Für Theme-Autoren

Die Theme-Auswahl ist vom CSS der Themes abgeschirmt, damit sich ein kaputtes Theme immer abschalten lässt. Farben und Schrift lassen sich trotzdem anpassen, und zwar über diese Variablen:

```css
:root {
    --theme-switcher-background: #2e3440;
    --theme-switcher-text: #d8dee9;
    --theme-switcher-accent: #81a1c1;
    --theme-switcher-accent-text: #14161c;
    --theme-switcher-font: "JetBrains Mono", monospace;
    --theme-switcher-scheme: dark; /* light bei hellen Themes */
}
```

Alle sind freiwillig, ohne sie behält die Auswahl ihr eigenes Aussehen. Setze sie auf `:root`, und Hintergrund und Text immer zusammen, damit die Schrift lesbar bleibt.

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
git tag v1.4.0.0 && git push origin v1.4.0.0
```

Der Workflow *Release* testet, baut, veröffentlicht die ZIP-Datei und trägt die Version in `manifest.json` ein.

## Dank

Die Screenshots zeigen die [freien Filme der Blender Foundation](https://studio.blender.org/films/), lizenziert unter CC BY. Das Cover des Plugins nutzt Farben und Kachelbilder von Omafin und Glassly sowie die Schrift Figtree (OFL). Filmdaten und Bilder stammen von [TMDB](https://www.themoviedb.org).

## Lizenz

[GPL-3.0](LICENSE)
