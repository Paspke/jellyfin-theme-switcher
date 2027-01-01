# Jellyfin Theme Switcher

**English** · [Deutsch](README.de.md)

A Jellyfin plugin for saving CSS themes and switching between them in the user menu. No more swapping custom CSS in the dashboard.

![Theme selection in Jellyfin](docs/settings.jpg)

- **One click to switch.** Every user picks a theme under *Themes* in the menu behind their picture. The choice follows the account.
- **Provided by the admin.** Themes you add in the dashboard are available to all users.
- **Own themes.** Users can save private themes that nobody else sees.
- **Extras.** Color variants and add-ons that each user switches on or off.
- **Preview images** come from the theme's GitHub page, or you set your own.
- **CSS for all themes.** Always loaded on top, for example for your own logo.
- **Clean switching.** The custom CSS from the dashboard is off while a theme is active, so themes do not mix.

Made for Jellyfin 12, tested with 12.0 and 12.4. The interface is available in English and German.

## Installation

**From the Jellyfin catalog**

1. Open *Dashboard > Plugins > Manage Repositories* and add this address:

   ```
   https://raw.githubusercontent.com/Paspke/jellyfin-theme-switcher/main/manifest.json
   ```

2. Install "Theme Switcher" from the plugin list.
3. Restart Jellyfin and reload the page in your browser.

**By hand**

1. Download the ZIP file of the [latest release](https://github.com/Paspke/jellyfin-theme-switcher/releases/latest).
2. Unpack it into a new folder `Theme Switcher` inside Jellyfin's `plugins` folder. In the official Docker image that is `/config/plugins`.
3. Restart Jellyfin and reload the page in your browser.

## Usage

**As an admin:** open *Dashboard > Themes*, choose *Add theme* and paste the `@import` line from the theme's instructions. All users can select it right away. If your dashboard already has custom CSS, one click turns it into a theme.

![Themes in the dashboard](docs/dashboard.jpg)

**As a user:** click your picture at the top right, open *Themes* and pick one. The TV layout and the older layouts do not have this menu, there it is under *Settings > Themes*. *Add theme* saves a theme only for you.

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

## For theme authors

The theme selection is shielded from theme CSS, so that a broken theme can always be switched off. Its colors and font can still be set, through these variables:

```css
:root {
    --theme-switcher-background: #2e3440;
    --theme-switcher-text: #d8dee9;
    --theme-switcher-accent: #81a1c1;
    --theme-switcher-accent-text: #14161c;
    --theme-switcher-font: "JetBrains Mono", monospace;
    --theme-switcher-scheme: dark; /* light for light themes */
}
```

All of them are optional, without them the selection keeps its own look. Set them on `:root`, and always set background and text together, so that the text stays readable.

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
git tag v1.4.0.0 && git push origin v1.4.0.0
```

The *Release* workflow tests, builds, publishes the ZIP file and adds the version to `manifest.json`.

## Credits

The screenshots show the [open movies of the Blender Foundation](https://studio.blender.org/films/), licensed under CC BY. The plugin cover uses the colors and library images of Omafin and Glassly, and the Figtree font (OFL). Movie data and artwork were loaded from [TMDB](https://www.themoviedb.org).

## License

[GPL-3.0](LICENSE)
