# Jellyfin Theme Switcher

**English** · [Deutsch](README.de.md)

A Jellyfin plugin for saving CSS themes and switching between them in the user settings. No more swapping custom CSS in the dashboard.

![Theme selection in the Jellyfin user settings](docs/settings.jpg)

- **One click to switch.** Every user picks a theme under *Settings > Themes*. The choice follows the account.
- **Provided by the admin.** Themes you add in the dashboard are available to all users.
- **Own themes.** Users can save private themes that nobody else sees.
- **Extras.** Color variants and add-ons that each user switches on or off.
- **Preview images** come from the theme's GitHub page, or you set your own.
- **CSS for all themes.** Always loaded on top, for example for your own logo.
- **Clean switching.** The custom CSS from the dashboard is off while a theme is active, so themes do not mix.

Made for Jellyfin 12, tested with 12.0 and 12.4. The interface is available in English and German.

## Example themes

The same page in nine themes, each selected with this plugin.

| **[Omafin Gruvbox](https://github.com/Paspke/omafin)** | **[Omafin Tokyo Night](https://github.com/Paspke/omafin)** |
|---|---|
| ![Omafin Gruvbox: home page](docs/themes/omafin-gruvbox.jpg) | ![Omafin Tokyo Night: home page](docs/themes/omafin-tokyo-night.jpg) |
| **[Glassly](https://github.com/Paspke/glassly)** | **[ElegantFin](https://github.com/lscambo13/ElegantFin)** |
| ![Glassly: home page](docs/themes/glassly.jpg) | ![ElegantFin: home page](docs/themes/elegantfin.jpg) |
| **[Abyss](https://github.com/AumGupta/abyss-jellyfin)** | **[Jellyfish](https://github.com/n00bcodr/Jellyfish)** |
| ![Abyss: home page](docs/themes/abyss.jpg) | ![Jellyfish: home page](docs/themes/jellyfish.jpg) |
| **[NeutralFin](https://github.com/KartoffelChipss/NeutralFin)** | **[Netflin](https://github.com/ahza-code/Netflin)** |
| ![NeutralFin: home page](docs/themes/neutralfin.jpg) | ![Netflin: home page](docs/themes/netflin.jpg) |
| **[Catppuccin Mocha](https://github.com/catppuccin/jellyfin)** | |
| ![Catppuccin Mocha: home page](docs/themes/catppuccin.jpg) | |

Import links for these themes, to paste into the plugin one at a time:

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

/* ElegantFin: Jellyfin 12 layout (extra) */
@import url("https://cdn.jsdelivr.net/gh/mihaif7/elegantfin-jf12@main/Theme/ElegantFin-jf12-modern-latest.css");

/* Catppuccin Mocha: two lines, paste both */
@import url("https://jellyfin.catppuccin.com/theme.css");
@import url("https://jellyfin.catppuccin.com/catppuccin-mocha.css");
```

The themes belong to their authors. Look at their pages for more variants and options.

## Installation

**By hand**

1. Run `npm run build` (see [Development](#development)).
2. Copy the folder `dist/Theme Switcher_<version>` into Jellyfin's `plugins` folder. In the official Docker image that is `/config/plugins`.
3. Restart Jellyfin and reload the page in your browser.

**From the Jellyfin catalog**

This works once this repository is public and has a first [release](#releasing). Add this address as a plugin repository in the dashboard, install "Theme Switcher" and restart Jellyfin.

```
https://raw.githubusercontent.com/Paspke/jellyfin-theme-switcher/main/manifest.json
```

## Usage

**As an admin:** open *Dashboard > Themes*, choose *Add theme* and paste the `@import` line from the theme's instructions. All users can select it right away. If your dashboard already has custom CSS, one click turns it into a theme.

![Themes in the dashboard](docs/dashboard.jpg)

**As a user:** open *Settings > Themes* and pick one. *Add theme* saves a theme only for you.

<details>
<summary>The theme editor with extras</summary>

![Theme editor](docs/editor.jpg)
</details>

## Good to know

- **Where themes work:** in the web client and in apps that load it from your server. Native apps such as Android TV, Swiftfin or Roku do not use CSS. Apps that bring their own copy of the web client do not load the plugin.
- **Loading order:** import link, the theme's CSS, active extras, CSS for all themes. Later rules win.
- **Other custom CSS:** the CSS from the dashboard and from *Settings > Display* is switched off while a theme is active. Neither is deleted.
- **Without a theme:** "Server default" shows the CSS from the dashboard, "Jellyfin without a theme" switches it off. If the dashboard has no CSS, there is only "Jellyfin default".
- **Login page:** shows the last theme used on the device. The CSS for all themes is always loaded there, so like the dashboard CSS it can be read without signing in.
- **Dashboard:** is never themed, as usual in Jellyfin.
- **A theme broke the page?** Open `…/web/?theme=off` and pick another one.
- **External files:** browsers load themes and preview images directly from their source. Links to GitHub files are rewritten to jsDelivr, because browsers refuse CSS straight from GitHub. Automatic preview images only come from GitHub and jsDelivr.
- **Pin a version:** links with `@main` always load the newest version. If the theme has releases, a link such as `@v1.0.0` keeps surprises away from your users.
- **Data:** everything is stored in `plugins/configurations/Jellyfin.Plugin.ThemeSwitcher.json`. Anyone with access to the server can read private themes there.
- **How it works:** the plugin adds a script to the `index.html` while it is being sent. No Jellyfin files are changed. This needs a web client that is served by Jellyfin itself.

## Development

You need Docker and Node.js. The .NET 10 SDK is optional.

```sh
npm ci && npx playwright install chromium
npm run build        # dist/theme-switcher_<version>.zip
npm test             # starts test servers in Docker, other version: JELLYFIN_VERSION=12.0 npm test
npm run dev          # test server to try things out, login: admin / test-password
npm run screenshots  # recreates the images in docs/
npm run cover        # redraws docs/cover.png
```

`EXTRA_PLUGINS=<folder> npm test` runs the tests together with other plugins.

### Releasing

Set `<Version>` in the `.csproj`, commit, and push a matching tag:

```sh
git tag v1.2.1.0 && git push origin v1.2.1.0
```

The *Release* workflow tests, builds, publishes the ZIP file and adds the version to `manifest.json`.

## Credits

The screenshots show the [open movies of the Blender Foundation](https://studio.blender.org/films/), licensed under CC BY. The plugin cover uses the logos and library images of Omafin and Glassly, and the Figtree font (OFL). Movie data and artwork were loaded from [TMDB](https://www.themoviedb.org).

## License

[GPL-3.0](LICENSE)
