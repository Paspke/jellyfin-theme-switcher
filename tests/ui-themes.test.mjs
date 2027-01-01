import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLUE, GREEN, LINK, RED, addTheme, expectOutline, open, openPanel, page, server, signIn } from './browser.mjs';
import { addUser, request } from './server.mjs';

test('server CSS is off with a theme and back on without one', async () => {
    await addUser(server, 'carl');
    await open({ user: 'carl' });
    await openPanel();
    // Does not touch the outline, so the server CSS would still show.
    await addTheme({ name: 'Ohne Rahmen', css: 'body { --x: 1; }' });
    await expectOutline('none');
    await page.getByLabel('Server-Standard').check();
    await expectOutline(RED);
});

test('link themes load, and broken links are reported', async () => {
    await addUser(server, 'dora');
    await open({ user: 'dora' });
    await openPanel();
    await addTheme({ name: 'Link', url: LINK });
    await expectOutline(GREEN);
    await addTheme({ name: 'Kaputt', url: 'https://themes.test/missing.css' });
    await page.getByText('konnte nicht geladen werden').waitFor();
    await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
    await page.getByLabel('Name').fill('x');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await page.getByText('Gib einen Import-Link oder CSS ein.').waitFor();
});

test('preview changes nothing until it is saved', async () => {
    await addUser(server, 'emil');
    await open({ user: 'emil' });
    await openPanel();
    await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
    await page.getByLabel('Import-Link', { exact: true }).fill(LINK);
    await page.getByRole('button', { name: 'Vorschau' }).click();
    await expectOutline(GREEN);
    await page.keyboard.press('Escape');
    await expectOutline(RED);
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.match(page.url(), /mypreferencesmenu/);
});

test('edit and delete an own theme', async () => {
    await addUser(server, 'fred');
    await open({ user: 'fred' });
    await openPanel();
    await addTheme({ name: 'Meins', css: 'body { outline: 3px solid green; }' });
    await expectOutline(GREEN);
    await page.getByRole('button', { name: 'Meins bearbeiten' }).click();
    await page.getByLabel('CSS', { exact: true }).fill('body { outline: 3px solid blue; }');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expectOutline(BLUE);
    await page.getByRole('button', { name: 'Meins bearbeiten' }).click();
    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('button', { name: 'Wirklich löschen?' }).click();
    await expectOutline(RED);
    assert.equal(await page.getByLabel('Server-Standard').isChecked(), true);
});

test('login page keeps the last theme, the next user gets their own', async () => {
    await addUser(server, 'gabi');
    await addUser(server, 'hans');
    await open({ user: 'gabi' });
    await openPanel();
    await addTheme({ name: 'Gabis', css: 'body { outline: 3px solid green; }' });
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.Dashboard.logout());
    await page.locator('#txtManualName').waitFor({ state: 'attached' });
    await expectOutline(GREEN);
    await page.reload();
    await page.locator('#txtManualName').waitFor({ state: 'attached' });
    await expectOutline(GREEN);
    await signIn('hans');
    await expectOutline(RED);
});

test('a theme that hides the whole page can be undone', async () => {
    await addUser(server, 'ines');
    await open({ user: 'ines' });
    await openPanel();
    await addTheme({ name: 'Weg', css: 'body { display: none !important; }' });
    // The panel itself is out of reach for themes.
    assert.equal(await page.getByLabel('Server-Standard').isVisible(), true);
    await page.goto(`${server.url}/web/?theme=off#/mypreferencesmenu`);
    await page.locator('.lnkThemeSwitcher').click();
    const saved = page.waitForResponse(r => r.url().endsWith('/ThemeSwitcher/Active') && r.request().method() === 'POST');
    await page.getByLabel('Server-Standard').check();
    await saved;
    await page.goto(`${server.url}/web/#/home`);
    await expectOutline(RED);
});

test('a theme colors the panel through variables and nothing else', async () => {
    await addUser(server, 'pia');
    await open({ user: 'pia' });
    await openPanel();
    const look = () => page.evaluate(() => {
        const root = [...document.documentElement.children].find(element => element.shadowRoot).shadowRoot;
        const { backgroundColor, color, colorScheme, fontFamily, width } = getComputedStyle(root.querySelector('dialog'));
        return { backgroundColor, color, colorScheme, fontFamily, width, accent: getComputedStyle(root.querySelector('input')).accentColor };
    });
    const standard = await look();
    assert.equal(standard.backgroundColor, 'rgb(29, 29, 31)');
    await addTheme({ name: 'Ohne Variablen', css: 'dialog, * { background: red !important; color: red !important; font-family: serif !important; width: 50px !important; }' });
    assert.deepEqual(await look(), standard);
    const variables = { background: 'rgb(255, 252, 240)', text: 'rgb(16, 15, 15)', accent: 'rgb(32, 94, 166)', 'accent-text': 'rgb(255, 255, 0)', font: 'monospace', scheme: 'light' };
    await addTheme({ name: 'Mit Variablen', css: `:root { ${Object.entries(variables).map(([ name, value ]) => `--theme-switcher-${name}: ${value};`).join(' ')} }` });
    assert.deepEqual(await look(), { backgroundColor: variables.background, color: variables.text, colorScheme: 'light', fontFamily: 'monospace', width: standard.width, accent: variables.accent });
    await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
    const save = await page.getByRole('button', { name: 'Speichern' }).evaluate(button => [ getComputedStyle(button).backgroundColor, getComputedStyle(button).color ]);
    assert.deepEqual(save, [ variables.accent, variables['accent-text'] ]);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await page.getByLabel('Server-Standard').check();
    await expectOutline(RED);
    assert.deepEqual(await look(), standard);
});

test('plain Jellyfin switches the server CSS off without a theme', async () => {
    await addUser(server, 'karl');
    await open({ user: 'karl' });
    await expectOutline(RED);
    await openPanel();
    await page.getByLabel('Jellyfin ohne Theme').check();
    await expectOutline('none');
    await page.reload();
    await page.locator('.lnkThemeSwitcher').click();
    assert.equal(await page.getByLabel('Jellyfin ohne Theme').isChecked(), true);
    await expectOutline('none');
});

test('CSS entered for the device is off with a theme too', async () => {
    const { id } = await addUser(server, 'lena');
    await open({ user: 'lena' });
    await page.evaluate(id => localStorage.setItem(`${id}-customCss`, 'body { outline: 3px solid green; }'), id);
    await page.reload();
    await expectOutline(GREEN);
    await openPanel();
    await addTheme({ name: 'Leer', css: 'body { --x: 1; }' });
    await expectOutline('none');
    await page.getByLabel('Server-Standard').check();
    await expectOutline(GREEN);
});

test('screenshots come from the repository README', async () => {
    await addUser(server, 'mira');
    await open({ user: 'mira' });
    const contacted = [];
    page.on('request', r => contacted.push(r.url()));
    await openPanel();
    await addTheme({ name: 'Ohne Repo', css: 'a{}' });
    await addTheme({ name: 'Kein README', url: 'https://github.com/test/empty/blob/main/a.css' });
    await addTheme({ name: 'Mit Bild', url: '@import url("https://cdn.jsdelivr.net/gh/test/theme@main/a.css");' });
    // home-old.png is missing, so the next match is used.
    await page.waitForFunction(() => {
        const images = document.querySelector('#themeSwitcherPanel').shadowRoot.querySelectorAll('.screenshot');
        return images.length === 1 && images[0].naturalWidth === 1 && images[0].src.endsWith('/gh/test/theme@main/img/home.png');
    });
    assert.deepEqual(contacted.filter(url => /elsewhere|shields|banner/.test(url)), []);

    await page.getByLabel('Server-Standard').check();
    await expectOutline(RED);
    await page.locator('.screenshot').click();
    await expectOutline(GREEN);

    await page.getByRole('button', { name: 'Mit Bild bearbeiten' }).click();
    assert.equal(await page.getByLabel('Import-Link', { exact: true }).inputValue(), '@import url("https://cdn.jsdelivr.net/gh/test/theme@main/a.css");');
});

test('each theme of a repository with several gets its own screenshot', async () => {
    await addUser(server, 'rosa');
    await open({ user: 'rosa' });
    await openPanel();
    await addTheme({ name: 'B', url: 'https://github.com/test/many/blob/main/themes/b/b.css' });
    await page.locator('.screenshot[src$="/many@main/themes/b/home.png"]').waitFor();
});
