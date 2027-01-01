/*
 * Theme Switcher, web client part.
 * Written without optional chaining and similar syntax because TV browsers are old.
 */
(function () {
    'use strict';

    if (window.ThemeSwitcher) return;

    // ---------------------------------------------------------------- texts

    const TEXTS = {
        en: {
            title: 'Themes',
            close: 'Close',
            standard: 'Jellyfin default',
            serverDefault: 'Server default',
            plain: 'Jellyfin without a theme',
            shared: 'Provided by the server',
            own: 'My themes',
            sharedAdmin: 'Themes for all users',
            adminHelp: 'Every user can pick these themes in the user menu under "Themes". They are not visible in the dashboard itself.',
            adminEmpty: 'No shared themes yet.',
            add: 'Add theme',
            edit: 'Edit',
            editName: 'Edit {0}',
            newTitle: 'Add theme',
            editTitle: 'Edit theme',
            name: 'Name',
            url: 'Import link',
            urlHelp: 'The @import line from the theme\'s instructions. A plain link to the CSS file works too.',
            css: 'CSS',
            cssHelp: 'Optional if an import link is set. Loaded after it, so you can adjust the theme here.',
            more: 'Extras and preview image',
            options: 'Extras',
            optionsHelp: 'Color variants or add-ons that everyone can switch on or off for themselves.',
            optionCss: 'Import link or CSS',
            optionDefault: 'On by default',
            optionAdd: 'Add extra',
            optionRemove: 'Remove extra',
            image: 'Link to a preview image',
            imageHelp: 'Optional. Without it, an image from the theme\'s GitHub page is used.',
            takeOver: 'Use the dashboard CSS as a theme',
            takeOverName: 'Server theme',
            common: 'CSS for all themes',
            commonHelp: 'Always loaded on top, no matter which theme is selected, and on the login page too. Good for your logo and small adjustments.',
            saved: 'Saved.',
            share: 'Available to all users',
            save: 'Save',
            preview: 'Preview',
            cancel: 'Cancel',
            remove: 'Delete',
            removeConfirm: 'Really delete?',
            removeConfirmShared: 'Delete for all users?',
            loading: 'Loading…',
            linkFailed: 'The CSS file behind the import link could not be loaded. Check the link.',
            safeMode: 'Themes are switched off for this visit (theme=off).',
            errName: 'Enter a name with at most 100 characters.',
            errUrl: 'This is not a valid import link. Example: @import url("https://…");',
            errEmpty: 'Enter an import link or some CSS.',
            errTooLarge: 'The CSS is larger than 1 MB.',
            errTooMany: 'You already have 50 themes. Delete one first.',
            errImage: 'The link to the preview image must start with http:// or https://.',
            errOption: 'Every extra needs a name and an import link or CSS. At most 20 extras are possible.',
            errGeneric: 'That did not work. Check the connection and try again.'
        },
        de: {
            title: 'Themes',
            close: 'Schließen',
            standard: 'Jellyfin-Standard',
            serverDefault: 'Server-Standard',
            plain: 'Jellyfin ohne Theme',
            shared: 'Vom Server bereitgestellt',
            own: 'Meine Themes',
            sharedAdmin: 'Themes für alle Nutzer',
            adminHelp: 'Jeder Nutzer kann diese Themes im Benutzermenü unter „Themes“ auswählen. Im Dashboard selbst sind sie nicht sichtbar.',
            adminEmpty: 'Noch keine freigegebenen Themes.',
            add: 'Theme hinzufügen',
            edit: 'Bearbeiten',
            editName: '{0} bearbeiten',
            newTitle: 'Theme hinzufügen',
            editTitle: 'Theme bearbeiten',
            name: 'Name',
            url: 'Import-Link',
            urlHelp: 'Die @import-Zeile aus der Anleitung des Themes. Ein einfacher Link zur CSS-Datei geht auch.',
            css: 'CSS',
            cssHelp: 'Optional, wenn ein Import-Link gesetzt ist. Wird danach geladen, so kannst du das Theme hier anpassen.',
            more: 'Zusätze und Vorschaubild',
            options: 'Zusätze',
            optionsHelp: 'Farbvarianten oder Erweiterungen, die jeder für sich an- und abschalten kann.',
            optionCss: 'Import-Link oder CSS',
            optionDefault: 'Standardmäßig an',
            optionAdd: 'Zusatz hinzufügen',
            optionRemove: 'Zusatz entfernen',
            image: 'Link zu einem Vorschaubild',
            imageHelp: 'Optional. Sonst wird ein Bild von der GitHub-Seite des Themes verwendet.',
            takeOver: 'CSS aus dem Dashboard als Theme übernehmen',
            takeOverName: 'Server-Theme',
            common: 'CSS für alle Themes',
            commonHelp: 'Wird immer zusätzlich geladen, egal welches Theme gewählt ist, auch auf der Login-Seite. Gut für dein Logo und kleine Anpassungen.',
            saved: 'Gespeichert.',
            share: 'Für alle Nutzer verfügbar',
            save: 'Speichern',
            preview: 'Vorschau',
            cancel: 'Abbrechen',
            remove: 'Löschen',
            removeConfirm: 'Wirklich löschen?',
            removeConfirmShared: 'Für alle Nutzer löschen?',
            loading: 'Lädt…',
            linkFailed: 'Die CSS-Datei hinter dem Import-Link konnte nicht geladen werden. Prüfe den Link.',
            safeMode: 'Themes sind für diesen Besuch abgeschaltet (theme=off).',
            errName: 'Gib einen Namen mit höchstens 100 Zeichen ein.',
            errUrl: 'Das ist kein gültiger Import-Link. Beispiel: @import url("https://…");',
            errEmpty: 'Gib einen Import-Link oder CSS ein.',
            errTooLarge: 'Das CSS ist größer als 1 MB.',
            errTooMany: 'Du hast schon 50 Themes. Lösche zuerst eines.',
            errImage: 'Der Link zum Vorschaubild muss mit http:// oder https:// beginnen.',
            errOption: 'Jeder Zusatz braucht einen Namen und einen Import-Link oder CSS. Höchstens 20 Zusätze sind möglich.',
            errGeneric: 'Das hat nicht geklappt. Prüfe die Verbindung und versuche es erneut.'
        }
    };

    function t(key) {
        const lang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
        return (TEXTS[lang] || TEXTS.en)[key];
    }

    // -------------------------------------------------------------- helpers

    function readCache(key) {
        try {
            return JSON.parse(localStorage.getItem(key));
        } catch (e) {
            return null;
        }
    }

    function writeCache(key, value) {
        try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // Storage blocked or full: the theme then only appears after the server has answered.
        }
    }

    function api(method, path, body) {
        const client = window.ApiClient;
        const request = { type: method, url: client.getUrl(path) };
        if (method !== 'DELETE') request.dataType = 'json';
        if (body) {
            request.data = JSON.stringify(body);
            request.contentType = 'application/json';
        }
        return client.ajax(request);
    }

    function errorText(error) {
        if (!error || typeof error.json !== 'function') return Promise.resolve(t('errGeneric'));
        return error.json().then(function (data) {
            return t('err' + data.Code) || t('errGeneric');
        }, function () {
            return t('errGeneric');
        });
    }

    function el(tag, props, children) {
        const node = document.createElement(tag);
        Object.keys(props || {}).forEach(function (key) {
            if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), props[key]);
            else if (key in node) node[key] = props[key];
            else node.setAttribute(key, props[key]);
        });
        (children || []).forEach(function (child) {
            if (child) node.append(child);
        });
        return node;
    }

    // ------------------------------------------------------- applying themes

    const ACTIVE_CACHE = 'themeSwitcher.active';

    // Stands for Jellyfin without any custom CSS. The server knows the same id.
    const PLAIN_ID = '00000000000000000000000000000001';

    // Way out if a theme hides the whole page: open /web/?theme=off
    const safeMode = /[?&]theme=off(&|$)/.test(location.search);

    let active = readCache(ACTIVE_CACHE);
    let preview = null;
    let appliedKey = '';
    let appliedNodes = [];
    let commonLink = document.querySelector('#themeSwitcherCommon');

    /** The admin area never loads custom CSS in Jellyfin. That also keeps it usable with a broken theme. */
    function isAdminArea() {
        return /^#!?\/(dashboard|metadata|configurationpage|wizard)/.test(location.hash);
    }

    function wantedTheme() {
        if (isAdminArea()) return null;
        return preview || (safeMode ? null : active);
    }

    /** Resolves to false if the theme's link could not be loaded. */
    function render() {
        const theme = wantedTheme();
        const key = theme ? JSON.stringify([ theme.Url, theme.Css, theme.Extras ]) : '';
        if (key === appliedKey) return Promise.resolve(true);
        appliedKey = key;

        const oldNodes = appliedNodes;
        const removeOld = function () {
            oldNodes.forEach(function (node) { node.remove(); });
        };
        appliedNodes = [];
        let loaded = Promise.resolve(true);

        if (theme && theme.Url) {
            const link = el('link', { rel: 'stylesheet', href: theme.Url });
            appliedNodes.push(link);
            loaded = new Promise(function (resolve) {
                link.addEventListener('load', function () { resolve(true); });
                link.addEventListener('error', function () { resolve(false); });
            });
            // Keep the old theme until the new one is there, otherwise the page flashes.
            loaded.then(removeOld);
        } else {
            removeOld();
        }
        // One element each, because @import only works at the start of a stylesheet.
        (theme ? [ theme.Css ].concat(theme.Extras || []) : []).filter(Boolean).forEach(function (css) {
            appliedNodes.push(el('style', { textContent: css }));
        });

        // At the end of the body they come after all of Jellyfin's own styles. Only the CSS for all themes comes later.
        appliedNodes.forEach(function (node) { document.body.insertBefore(node, commonLink); });
        updateCustomCss();
        return loaded;
    }

    /**
     * Switches Jellyfin's custom CSS off while a theme is active: the server-wide CSS from the dashboard
     * and the CSS a user entered for the device. Jellyfin renders both right after the link to its own theme.
     */
    function updateCustomCss() {
        const media = wantedTheme() ? 'not all' : '';
        document.querySelectorAll('#reactRoot link[href*="themes/"] ~ style').forEach(function (style) {
            if (style.media !== media) style.media = media;
        });
        if (commonLink) {
            const commonMedia = isAdminArea() || safeMode ? 'not all' : '';
            if (commonLink.media !== commonMedia) commonLink.media = commonMedia;
        }
    }

    /** After a change. Otherwise the server has already put the link into the page. */
    function setCommon(version) {
        if (commonLink) commonLink.remove();
        commonLink = version ? el('link', { rel: 'stylesheet', href: '../ThemeSwitcher/common.css?v=' + version }) : null;
        if (commonLink) document.body.append(commonLink);
        updateCustomCss();
    }

    function setActive(theme) {
        active = theme || null;
        writeCache(ACTIVE_CACHE, active);
        return render();
    }

    // ------------------------------------------------ following the web client

    let knownSession = '';
    let lastSync = 0;

    function currentSession() {
        const client = window.ApiClient;
        if (!client || !client.getCurrentUserId() || !client.accessToken()) return '';
        return client.serverAddress() + '|' + client.getCurrentUserId();
    }

    function sync() {
        const session = currentSession();
        lastSync = Date.now();
        api('GET', 'ThemeSwitcher/Active').then(function (result) {
            if (session === currentSession()) setActive(result.Theme);
        }, function (error) {
            // Plugin removed, or another server without the plugin.
            if (error && error.status === 404) setActive(null);
        });
    }

    function onPageChange() {
        const session = currentSession();
        if (session !== knownSession) {
            knownSession = session;
            // After signing out the last theme stays for the login page.
            if (session) sync();
        }
        render();
        updateCustomCss();
        if (document.querySelector('#app-user-menu')) addMenuEntry();
        else addSettingsEntry();
    }

    const PALETTE = 'M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10c1.38 0 2.5-1.12 2.5-2.5 0-.61-.23-1.2-.64-1.67-.08-.1-.13-.21-.13-.33 0-.28.22-.5.5-.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9'
        + 'm5.5 11c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m-3-4c-.83 0-1.5-.67-1.5-1.5S13.67 6 14.5 6s1.5.67 1.5 1.5S15.33 9 14.5 9'
        + 'M5 11.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5S7.33 13 6.5 13 5 12.33 5 11.5m6-4c0 .83-.67 1.5-1.5 1.5S8 8.33 8 7.5 8.67 6 9.5 6s1.5.67 1.5 1.5';

    /** The menu behind the user's picture. Not in the dashboard, where a theme would not be visible. */
    function addMenuEntry() {
        const menu = document.querySelector('#app-user-menu');
        const settings = menu.querySelector('a[href^="#/mypreferencesmenu"]');
        if (!settings || isAdminArea() || menu.querySelector('.lnkThemeSwitcher')) return;

        const entry = settings.cloneNode(true);
        entry.classList.remove('Mui-focusVisible');
        entry.classList.add('lnkThemeSwitcher');
        entry.setAttribute('href', '#');
        entry.setAttribute('tabindex', '-1');
        const icon = entry.querySelector('svg');
        icon.setAttribute('data-testid', 'PaletteIcon');
        icon.innerHTML = '<path d="' + PALETTE + '"></path>';
        entry.querySelector('.MuiListItemText-primary').textContent = t('title');
        entry.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            menu.querySelector('.MuiBackdrop-root').click();
            // An open menu would take the focus back.
            setTimeout(openPanel);
        });
        settings.after(entry);
    }

    /** For the TV layout and the older layouts, which do not have that menu. */
    function addSettingsEntry() {
        const page = document.querySelector('#myPreferencesMenuPage');
        const display = page && page.querySelector('.lnkDisplayPreferences');
        if (!display || page.querySelector('.lnkThemeSwitcher')) return;

        // Admins can open other users' settings. The theme panel only ever changes your own.
        const match = /[?&]userId=([^&]+)/.exec(location.hash);
        if (match && match[1] !== window.ApiClient.getCurrentUserId()) return;

        const entry = display.cloneNode(true);
        entry.classList.remove('lnkDisplayPreferences');
        entry.classList.add('lnkThemeSwitcher');
        entry.setAttribute('href', '#');
        const icon = entry.querySelector('.listItemIcon');
        icon.classList.remove('tv');
        icon.classList.add('palette');
        entry.querySelector('.listItemBodyText').textContent = t('title');
        entry.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openPanel();
        });
        display.after(entry);
    }

    // ---------------------------------------------------------- screenshots

    const CDN = 'https://cdn.jsdelivr.net/gh/';
    const screenshots = {};

    /** Resolves to the addresses of the screenshots in the README of a theme's repository, best match first. */
    function findScreenshots(source) {
        const parts = source.split('/');
        const repository = parts.slice(0, 2).join('/');
        const folders = parts.slice(2, -1);
        if (!screenshots[repository]) {
            const base = CDN + repository + '/';
            screenshots[repository] = fetch(base + 'README.md').then(function (response) {
                return response.ok ? response.text() : '';
            }).then(function (readme) {
                return parseScreenshots(readme, base);
            }, function () {
                delete screenshots[repository];
                return [];
            });
        }
        return screenshots[repository].then(function (urls) {
            // Repositories with several themes usually keep the screenshots of each one next to its CSS file.
            const score = function (url) {
                const path = url.slice(url.indexOf(repository + '/') + repository.length + 1).split('/');
                let shared = 0;
                while (shared < folders.length && folders[shared] === path[shared]) shared++;
                return (/home[^/]*$/i.test(url) ? 100 : 0) + shared;
            };
            return urls.map(function (url, index) {
                return { url: url, score: score(url), index: index };
            }).sort(function (a, b) {
                return b.score - a.score || a.index - b.index;
            }).map(function (entry) { return entry.url; });
        });
    }

    function parseScreenshots(readme, base) {
        const pattern = /!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+?src\s*=\s*["']([^"']+)/gi;
        const found = [];
        let match;
        while ((match = pattern.exec(readme))) {
            let url;
            try {
                // A leading slash means the root of the repository.
                url = new URL((match[1] || match[2]).replace(/^\/(?!\/)/, ''), base).href;
            } catch (e) {
                continue;
            }
            url = url
                .replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/([^/]+)\//, CDN + '$1@$2/')
                .replace(/^(https:\/\/cdn\.jsdelivr\.net\/[^?]+)\?.*/, '$1');

            // Only GitHub's own addresses, so that a README cannot make the browser contact any other server.
            const isUpload = /^https:\/\/(user-images\.githubusercontent\.com|github\.com\/user-attachments\/assets)\//.test(url);
            const isFile = /^https:\/\/(cdn\.jsdelivr\.net\/gh|raw\.githubusercontent\.com)\/.+\.(png|jpe?g|webp|gif|avif)$/i.test(url);
            const isDecoration = /(logo|banner|badge|icon|install)[^/]*$/i.test(url);
            if ((isUpload || isFile) && !isDecoration && found.indexOf(url) < 0) found.push(url);
        }
        return found;
    }

    /** An image that removes itself if there is none to show. */
    function createScreenshot(theme) {
        const image = el('img', { className: 'screenshot', alt: '' });
        const own = theme.Image ? [ theme.Image ] : [];
        // With an image of its own, the repository is never contacted.
        (own.length ? Promise.resolve(own) : findScreenshots(theme.Source)).then(function (urls) {
            const rest = urls.slice(0, 3);
            const next = function () {
                if (rest.length) image.src = rest.shift();
                else image.remove();
            };
            image.addEventListener('error', next);
            next();
        });
        return image;
    }

    // ------------------------------------------------------------ interface

    // Themes cannot reach into the panel, only these variables get through:
    // --theme-switcher-background, -text, -accent, -accent-text, -font and -scheme (dark or light).
    const STYLES = `
        * { box-sizing: border-box; }
        dialog {
            font-size: 16px; line-height: 1.4;
            font-family: var(--theme-switcher-font, "Noto Sans", "Noto Sans HK", "Noto Sans JP", "Noto Sans KR", "Noto Sans SC", "Noto Sans TC", sans-serif);
            position: fixed; inset: 0 0 0 auto; margin: 0; border: 0; padding: 0;
            width: 27rem; max-width: 100%; height: 100%; max-height: none;
            background: var(--theme-switcher-background, #1d1d1f); color: var(--theme-switcher-text, #eee);
            color-scheme: var(--theme-switcher-scheme, dark);
            box-shadow: 0 0 2rem rgba(0, 0, 0, .6);
        }
        dialog::backdrop { background: transparent; }
        .view { padding: 1.25rem; max-width: 50rem; }
        dialog .view { padding-bottom: calc(1.25rem + env(safe-area-inset-bottom)); }
        header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
        h1 { font-size: 1.35rem; font-weight: 500; margin: 0; }
        h2 { font-size: .9rem; font-weight: 500; opacity: .75; margin: 1.5rem 0 .5rem; }
        p { margin: 0 0 1rem; }
        ul { list-style: none; margin: 0; padding: 0; }
        li { border-bottom: 1px solid rgba(128, 128, 128, .3); }
        .row { display: flex; align-items: center; gap: .5rem; }
        .row > label, .row > span { flex: 1; min-width: 0; padding: .8rem 0; overflow-wrap: anywhere; }
        .screenshot {
            display: block; width: 100%; max-width: 24rem; height: 12.5rem; margin-bottom: 1rem; cursor: pointer;
            object-fit: cover; object-position: top; background: rgba(128, 128, 128, .15); border-radius: .35rem;
        }
        label.choice { display: flex; align-items: center; gap: .75rem; cursor: pointer; }
        input[type=radio], input[type=checkbox] { width: 1.2rem; height: 1.2rem; margin: 0; flex: none; accent-color: var(--theme-switcher-accent, #00a4dc); }
        .options { padding: 0 0 .8rem 1.95rem; }
        .options[hidden] { display: none; }
        .options label { padding: .35rem 0; }
        details { margin-bottom: 1.1rem; }
        summary { cursor: pointer; padding: .4rem 0; }
        summary:focus { outline: 2px solid var(--theme-switcher-accent, #00a4dc); outline-offset: 2px; }
        details h2 { margin-top: .75rem; }
        fieldset { margin: 0 0 1rem; padding: 1rem; border: 1px solid rgba(128, 128, 128, .4); border-radius: .35rem; }
        fieldset textarea { min-height: 4.5rem; }
        textarea.common { min-height: 9rem; }
        .field { display: block; margin-bottom: 1.1rem; }
        .field > span { display: block; margin-bottom: .3rem; }
        .field > small { display: block; margin-top: .3rem; opacity: .75; font-size: .85rem; }
        input[type=text], textarea {
            width: 100%; padding: .6rem .7rem; font: inherit; color: inherit;
            background: rgba(128, 128, 128, .15); border: 1px solid rgba(128, 128, 128, .5); border-radius: .25rem;
        }
        textarea { min-height: 14rem; resize: vertical; font: .85rem/1.5 ui-monospace, Menlo, Consolas, monospace; white-space: pre; tab-size: 4; }
        button {
            font: inherit; color: inherit; cursor: pointer; padding: .55rem 1rem;
            background: rgba(128, 128, 128, .25); border: 0; border-radius: .25rem;
        }
        button:hover { background: rgba(128, 128, 128, .4); }
        button.primary { background: var(--theme-switcher-accent, #0078a3); color: var(--theme-switcher-accent-text, #fff); }
        button.primary:hover { box-shadow: inset 0 0 0 10rem rgba(0, 0, 0, .13); }
        button.danger { background: #b3261e; color: #fff; }
        button:disabled { opacity: .5; cursor: default; }
        button:focus, input:focus, textarea:focus { outline: 2px solid var(--theme-switcher-accent, #00a4dc); outline-offset: 2px; }
        .actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1.25rem; }
        .actions .end { margin-left: auto; }
        .message { min-height: 1.4em; margin: 1rem 0 0; }
        @media (max-width: 40rem) {
            dialog { inset: auto 0 0 0; width: 100%; height: 70%; border-radius: .75rem .75rem 0 0; }
            textarea { min-height: 9rem; }
        }
    `;

    /**
     * Shows the theme list and the editor inside `view`.
     * In admin mode there are only the shared themes and nothing to select.
     */
    function createManager(view, adminMode, onClose) {
        let message;

        function show(title, children) {
            message = el('p', { className: 'message', role: 'status' });
            view.replaceChildren(
                el('header', {}, [
                    el('h1', { textContent: title }),
                    onClose && el('button', { type: 'button', textContent: t('close'), onclick: onClose })
                ]),
                ...children.filter(Boolean),
                message
            );
        }

        function say(text) {
            message.textContent = text;
        }

        function fail(error) {
            return errorText(error).then(say);
        }

        function reportLink(loaded) {
            say(loaded ? '' : t('linkFailed'));
        }

        function showList(focusId) {
            return api('GET', 'ThemeSwitcher/Themes').then(function (data) {
                renderList(data);
                const target = focusId && view.querySelector('[data-id="' + focusId + '"]')
                    || view.querySelector('input:checked') || view.querySelector('ul button, .add');
                if (!adminMode || focusId) target.focus();
            }, function (error) {
                show(adminMode ? t('sharedAdmin') : t('title'), []);
                return fail(error);
            });
        }

        function renderList(data) {
            const shared = data.Themes.filter(function (theme) { return theme.IsShared; });
            const own = data.Themes.filter(function (theme) { return !theme.IsShared; });

            function isSelected(theme) {
                return (data.SelectedId || null) === theme.Id;
            }

            function select(id) {
                change('Active', { ThemeId: id });
            }

            function change(path, body) {
                say('');
                api('POST', 'ThemeSwitcher/' + path, body).then(function (result) {
                    return setActive(result.Theme).then(reportLink);
                }).catch(function (error) {
                    return showList().then(function () { return fail(error); });
                });
            }

            function row(theme) {
                const screenshot = (theme.Image || theme.Source) && createScreenshot(theme);
                if (screenshot) {
                    // For the mouse only. Keyboards and screen readers use the radio button or "Edit".
                    screenshot.addEventListener('click', function () {
                        screenshot.parentElement.querySelector(adminMode ? 'button' : 'input').click();
                    });
                }
                const options = !adminMode && (theme.Options || []).length > 0 && el('div', { className: 'options', hidden: !isSelected(theme) }, theme.Options.map(function (option) {
                    return el('label', { className: 'choice' }, [
                        el('input', {
                            type: 'checkbox',
                            checked: option.IsEnabled,
                            onchange: function (e) { change('Options', { ThemeId: theme.Id, OptionId: option.Id, IsEnabled: e.target.checked }); }
                        }),
                        el('span', { textContent: option.Name })
                    ]);
                }));
                const label = adminMode ?
                    el('span', { textContent: theme.Name }) :
                    el('label', { className: 'choice' }, [
                        el('input', {
                            type: 'radio',
                            name: 'theme',
                            checked: isSelected(theme),
                            onchange: function () {
                                view.querySelectorAll('.options').forEach(function (other) { other.hidden = other !== options; });
                                select(theme.Id);
                            }
                        }),
                        el('span', { textContent: theme.Name })
                    ]);
                return el('li', {}, [
                    el('div', { className: 'row' }, [
                        label,
                        theme.CanEdit && el('button', {
                            type: 'button',
                            textContent: t('edit'),
                            'aria-label': t('editName').replace('{0}', function () { return theme.Name; }),
                            'data-id': theme.Id,
                            onclick: function () {
                                api('GET', 'ThemeSwitcher/Themes/' + theme.Id).then(function (content) {
                                    showEditor(content, data.IsAdmin);
                                }).catch(fail);
                            }
                        })
                    ]),
                    options,
                    screenshot
                ]);
            }

            const add = el('div', { className: 'actions' }, [
                el('button', {
                    type: 'button',
                    className: 'primary add',
                    textContent: t('add'),
                    onclick: function () { showEditor(null, data.IsAdmin); }
                })
            ]);

            if (adminMode) {
                if (data.HasServerCss) add.append(el('button', { type: 'button', textContent: t('takeOver'), onclick: takeOver }));
                show(t('sharedAdmin'), [
                    el('p', { textContent: t('adminHelp') }),
                    shared.length ? el('ul', {}, shared.map(row)) : el('p', { textContent: t('adminEmpty') }),
                    add,
                    ...renderCommon()
                ]);
                return;
            }

            show(t('title'), [
                safeMode && el('p', { textContent: t('safeMode') }),
                el('ul', {}, data.HasServerCss ? [
                    row({ Id: null, Name: t('serverDefault') }),
                    row({ Id: PLAIN_ID, Name: t('plain') })
                ] : [ row({ Id: null, Name: t('standard') }) ]),
                shared.length > 0 && el('h2', { textContent: t('shared') }),
                shared.length > 0 && el('ul', {}, shared.map(row)),
                own.length > 0 && el('h2', { textContent: t('own') }),
                own.length > 0 && el('ul', {}, own.map(row)),
                add
            ]);
        }

        /** Opens the editor with the CSS from the dashboard. The dashboard itself stays as it is. */
        function takeOver() {
            api('GET', 'Branding/Configuration').then(function (branding) {
                showEditor({ Name: t('takeOverName'), Css: branding.CustomCss, IsShared: true }, true);
            }).catch(fail);
        }

        function renderCommon() {
            const css = el('textarea', { className: 'common', spellcheck: false, disabled: true, 'aria-label': t('common') });
            const button = el('button', {
                type: 'button',
                className: 'primary',
                textContent: t('save'),
                disabled: true,
                onclick: function () {
                    say('');
                    api('POST', 'ThemeSwitcher/Common', { Css: css.value }).then(function (result) {
                        setCommon(result.Version);
                        say(t('saved'));
                    }).catch(fail);
                }
            });
            // Editing starts once the current text is there, so that it cannot be overwritten by accident.
            api('GET', 'ThemeSwitcher/Common').then(function (result) {
                css.value = result.Css || '';
                css.disabled = button.disabled = false;
            }).catch(fail);
            return [
                el('h2', { textContent: t('common') }),
                el('p', { textContent: t('commonHelp') }),
                css,
                el('div', { className: 'actions' }, [ button ])
            ];
        }

        /** `theme` is null for a new theme. Without an id it is new too, but already filled in. */
        function showEditor(theme, isAdmin) {
            const name = el('input', { type: 'text', maxLength: 100, value: theme ? theme.Name : '' });
            const url = el('input', {
                type: 'text',
                value: theme && theme.Url ? '@import url("' + theme.Url + '");' : '',
                placeholder: '@import url("https://…");',
                spellcheck: false
            });
            const css = el('textarea', { value: theme && theme.Css || '', spellcheck: false });
            css.setAttribute('autocapitalize', 'off');
            const share = el('input', { type: 'checkbox', checked: adminMode || Boolean(theme && theme.IsShared) });
            const image = el('input', { type: 'text', value: theme && theme.Image || '', placeholder: 'https://', spellcheck: false });
            const options = el('div', {}, (theme && theme.Options || []).map(optionFields));
            const id = theme && theme.Id || null;

            function field(label, input, help) {
                // Otherwise the help would be read out as part of the field's name.
                input.setAttribute('aria-label', label);
                input.setAttribute('aria-description', help || '');
                return el('label', { className: 'field' }, [
                    el('span', { textContent: label }),
                    input,
                    help && el('small', { textContent: help })
                ]);
            }

            function values() {
                return {
                    Name: name.value,
                    Url: url.value,
                    Css: css.value,
                    Image: image.value,
                    IsShared: isAdmin && share.checked,
                    Options: Array.from(options.children).map(function (fields) { return fields.values(); })
                };
            }

            function optionFields(option) {
                const optionName = el('input', { type: 'text', maxLength: 100, value: option.Name || '' });
                const optionCss = el('textarea', { value: option.Css || '', placeholder: '@import url("https://…");', spellcheck: false });
                const isDefault = el('input', { type: 'checkbox', checked: Boolean(option.IsDefault) });
                const fields = el('fieldset', {}, [
                    field(t('name'), optionName),
                    field(t('optionCss'), optionCss),
                    el('label', { className: 'choice' }, [ isDefault, el('span', { textContent: t('optionDefault') }) ]),
                    el('div', { className: 'actions' }, [
                        el('button', { type: 'button', textContent: t('optionRemove'), onclick: function () { fields.remove(); addOption.focus(); } })
                    ])
                ]);
                fields.values = function () {
                    return { Id: option.Id || null, Name: optionName.value, Css: optionCss.value, IsDefault: isDefault.checked };
                };
                return fields;
            }

            const addOption = el('button', {
                type: 'button',
                textContent: t('optionAdd'),
                onclick: function () {
                    options.append(optionFields({}));
                    options.lastChild.querySelector('input').focus();
                }
            });

            function leave(focusId) {
                preview = null;
                render();
                return showList(focusId);
            }

            function save(e) {
                e.preventDefault();
                saveButton.disabled = true;
                say('');
                api('POST', 'ThemeSwitcher/Themes' + (id ? '/' + id : ''), values()).then(function (saved) {
                    // A new theme is one you want to use. In the dashboard you only add it for others.
                    const selected = !id && !adminMode ? api('POST', 'ThemeSwitcher/Active', { ThemeId: saved.Id }) : api('GET', 'ThemeSwitcher/Active');
                    return selected.then(function (result) {
                        preview = null;
                        const applied = setActive(result.Theme);
                        return showList(saved.Id).then(function () {
                            return applied.then(reportLink);
                        });
                    });
                }).catch(function (error) {
                    saveButton.disabled = false;
                    return fail(error);
                });
            }

            function showPreview() {
                // A theme that is still being typed may hold a GitHub link, which only the server rewrites.
                api('POST', 'ThemeSwitcher/Preview', values()).then(function (result) {
                    preview = result;
                    return render().then(reportLink);
                }).catch(fail);
            }

            function remove() {
                if (!removeButton.classList.contains('danger')) {
                    removeButton.classList.add('danger');
                    removeButton.textContent = theme.IsShared ? t('removeConfirmShared') : t('removeConfirm');
                    return;
                }
                api('DELETE', 'ThemeSwitcher/Themes/' + id).then(function () {
                    if (active && active.Id === id) setActive(null);
                    return leave();
                }).catch(fail);
            }

            const saveButton = el('button', { type: 'submit', className: 'primary', textContent: t('save') });
            const removeButton = id && el('button', { type: 'button', className: 'end', textContent: t('remove'), onclick: remove });

            show(id ? t('editTitle') : t('newTitle'), [
                el('form', { noValidate: true, onsubmit: save }, [
                    field(t('name'), name),
                    field(t('url'), url, t('urlHelp')),
                    field(t('css'), css, t('cssHelp')),
                    el('details', { open: Boolean(image.value || options.children.length) }, [
                        el('summary', { textContent: t('more') }),
                        el('h2', { textContent: t('options') }),
                        el('p', { textContent: t('optionsHelp') }),
                        options,
                        el('div', { className: 'field' }, [ addOption ]),
                        field(t('image'), image, t('imageHelp'))
                    ]),
                    isAdmin && el('label', { className: 'choice' }, [ share, el('span', { textContent: t('share') }) ]),
                    el('div', { className: 'actions' }, [
                        saveButton,
                        !adminMode && el('button', { type: 'button', textContent: t('preview'), onclick: showPreview }),
                        el('button', { type: 'button', textContent: t('cancel'), onclick: function () { leave(id); } }),
                        removeButton
                    ])
                ])
            ]);
            name.focus();
        }

        show(adminMode ? t('sharedAdmin') : t('title'), []);
        say(t('loading'));
        return showList();
    }

    /** The shadow root keeps themes from restyling, or hiding, the theme settings. */
    function createRoot(host, children) {
        const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
        root.replaceChildren(el('style', { textContent: STYLES }), ...children);
    }

    // Shortcuts of Jellyfin and other plugins must not react to typing in a shadow root: they only see its host,
    // not the text field. Some listen before the event gets there, so it is stopped at the very first stop.
    const keyHandlers = new WeakMap();
    [ 'keydown', 'keyup', 'keypress' ].forEach(function (type) {
        window.addEventListener(type, function (e) {
            const host = e.composedPath().find(function (node) { return keyHandlers.has(node); });
            if (host) keyHandlers.get(host)(e);
        }, true);
    });

    function openPanel() {
        if (document.querySelector('#themeSwitcherPanel')) return;
        const opener = document.activeElement;
        const host = el('div', { id: 'themeSwitcherPanel' });
        host.style.cssText = 'all: initial !important';
        const view = el('div', { className: 'view' });
        const dialog = el('dialog', { 'aria-label': t('title') }, [ view ]);

        // The back button closes the panel instead of leaving the page.
        const close = function () { history.back(); };
        history.pushState(history.state, '');
        window.addEventListener('popstate', function () {
            preview = null;
            host.remove();
            render();
            if (opener && opener.isConnected) opener.focus();
        }, { once: true });

        dialog.addEventListener('cancel', function (e) {
            e.preventDefault();
            close();
        });
        dialog.addEventListener('click', function (e) {
            if (e.target === dialog) close();
        });
        keyHandlers.set(host, function (e) {
            e.stopImmediatePropagation();
            if (e.type !== 'keydown') return;
            const target = e.composedPath()[0];
            if (e.key === 'Enter' && (target.type === 'radio' || target.type === 'checkbox')) {
                e.preventDefault();
                target.click();
                return;
            }
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            if (target.tagName === 'TEXTAREA') return;
            // For remote controls. Without this, arrow keys would also change the selected radio button.
            const items = Array.from(dialog.querySelectorAll('button:not(:disabled), input, textarea, summary')).filter(function (item) {
                return item.getClientRects().length > 0;
            });
            const next = items[items.indexOf(target) + (e.key === 'ArrowDown' ? 1 : -1)];
            e.preventDefault();
            if (next) next.focus();
        });

        createRoot(host, [ dialog ]);
        // Next to the body, not in it: a theme that hides the body must not hide the way to switch it off.
        document.documentElement.append(host);
        dialog.showModal();
        createManager(view, false, close);
    }

    window.ThemeSwitcher = {
        mountAdmin: function (host) {
            const view = el('div', { className: 'view' });
            createRoot(host, [ view ]);
            createManager(view, true, null);
            keyHandlers.set(host, function (e) {
                const target = e.composedPath()[0];
                if (target.tagName === 'TEXTAREA' || target.type === 'text') e.stopImmediatePropagation();
            });
        }
    };

    // ---------------------------------------------------------------- start

    render();
    // Runs before the browser paints, so neither the custom CSS nor the missing entry is ever visible.
    const observer = new MutationObserver(onPageChange);
    observer.observe(document.querySelector('#reactRoot'), { childList: true, subtree: true, characterData: true });
    // The user menu is added next to it.
    observer.observe(document.body, { childList: true });
    window.addEventListener('hashchange', onPageChange);
    window.addEventListener('popstate', onPageChange);
    document.addEventListener('visibilitychange', function () {
        // Picks up a theme chosen on another device in apps that are never reloaded.
        if (!document.hidden && knownSession && Date.now() - lastSync > 30000) sync();
    });
})();
