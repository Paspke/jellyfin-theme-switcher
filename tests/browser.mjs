// Browser helpers. Importing this file starts a server and a browser for the test file.
import assert from 'node:assert/strict';
import { after, afterEach, before } from 'node:test';
import { chromium } from 'playwright';
import { PASSWORD, addUser, request, startServer } from './server.mjs';

export const RED = 'rgb(255, 0, 0)';
export const GREEN = 'rgb(0, 128, 0)';
export const BLUE = 'rgb(0, 0, 255)';
export const LINK = 'https://themes.test/green.css';

const README = `
![Banner](img/banner.png)
![Stars](https://img.shields.io/github/stars/test/theme.png)
![Tracker](https://elsewhere.test/home.png)
<img width="400" src="./img/movies.png">
![Missing](/img/home-old.png?raw=true)
![Home](https://github.com/test/theme/blob/main/img/home.png?raw=true)
`;

export let server, browser, page, context;

before(async () => {
    server = await startServer();
    browser = await chromium.launch();
    // The server-wide CSS that exists before the plugin is used.
    await request(server, server.admin, 'POST', '/System/Configuration/Branding', { CustomCss: 'body { outline: 3px solid red; }', SplashscreenEnabled: false });
});
after(async () => {
    await browser?.close();
    server?.stop();
});
afterEach(async t => {
    if (!t.passed && process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${t.name.replace(/\W+/g, '-')}.png` });
    await context.close();
});

export async function open({ user, ...options }) {
    context = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 }, ...options });
    page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.route('https://themes.test/**', route => route.request().url() === LINK ?
        route.fulfill({ contentType: 'text/css', body: 'body { outline: 3px solid green; }' }) :
        route.fulfill({ status: 404 }));
    // A theme repository. Only the two screenshots exist.
    const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await page.route('https://cdn.jsdelivr.net/gh/test/**', route => {
        const path = route.request().url().split('/gh/test/')[1];
        const headers = { 'Access-Control-Allow-Origin': '*' };
        if (path === 'theme@main/README.md') return route.fulfill({ headers, body: README });
        if (path === 'many@main/README.md') return route.fulfill({ headers, body: '![](themes/a/home.png) ![](themes/b/details.png) ![](themes/b/home.png)' });
        if (/^(theme@main\/img\/(movies|home)|many@main\/themes\/.+)\.png$/.test(path)) return route.fulfill({ headers, contentType: 'image/png', body: pixel });
        if (path.endsWith('.css')) return route.fulfill({ headers, contentType: 'text/css', body: 'body { outline: 3px solid green; }' });
        return route.fulfill({ status: 404 });
    });
    if (user) await signIn(user);
}

export async function signIn(user) {
    await page.goto(`${server.url}/web/`);
    await page.locator('#txtManualName').fill(user);
    await page.locator('#txtManualPassword').fill(PASSWORD);
    await page.locator('.manualLoginForm button[type=submit]').click();
    await page.waitForURL(/#\/home/);
}

/** Opens the theme selection from the menu behind the user's picture. */
export async function clickEntry() {
    await page.locator('[aria-controls="app-user-menu"]').click();
    await page.locator('#app-user-menu .lnkThemeSwitcher').click();
}

export async function openPanel() {
    await page.goto(`${server.url}/web/#/mypreferencesmenu`);
    await clickEntry();
    await page.getByRole('dialog').getByRole('button', { name: 'Theme hinzufügen' }).waitFor();
}

export async function addTheme({ name, url = '', css = '', share }) {
    await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('Import-Link', { exact: true }).fill(url);
    await page.getByLabel('CSS', { exact: true }).fill(css);
    if (share) await page.getByLabel('Für alle Nutzer verfügbar').check();
    await page.getByRole('button', { name: 'Speichern' }).click();
    await page.getByRole('button', { name: `${name} bearbeiten` }).waitFor();
}

export const outline = () => page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return style.outlineStyle === 'none' ? 'none' : style.outlineColor;
});
export async function expectOutline(expected) {
    for (let i = 0; i < 50 && await outline() !== expected; i++) await page.waitForTimeout(100);
    assert.equal(await outline(), expected);
}
