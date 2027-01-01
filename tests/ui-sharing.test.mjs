import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLUE, GREEN, LINK, RED, addTheme, clickEntry, context, expectOutline, open, openPanel, page, server, signIn } from './browser.mjs';
import { addUser, request } from './server.mjs';

test('admin shares a theme, a user picks it, and it follows the account', async () => {
    await open({ user: 'admin' });
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await page.getByRole('heading', { name: 'Themes für alle Nutzer' }).waitFor();
    await addTheme({ name: 'Blau', css: 'body { outline: 3px solid blue; }' });
    assert.equal(await page.getByRole('radio').count(), 0);
    await context.close();

    await addUser(server, 'anna');
    await open({ user: 'anna' });
    await expectOutline(RED);
    await openPanel();
    assert.equal(await page.getByLabel('Server-Standard').isChecked(), true);
    assert.equal(await page.getByRole('button', { name: /bearbeiten/ }).count(), 0);
    await page.getByLabel('Blau').check();
    await expectOutline(BLUE);
    await context.close();

    await open({ user: 'anna' });
    await expectOutline(BLUE);
});

test('the dashboard is never themed', async () => {
    await open({ user: 'admin' });
    await openPanel();
    await addTheme({ name: 'Adminblau', css: 'body { outline: 3px solid blue; }' });
    await expectOutline(BLUE);
    await page.goto(`${server.url}/web/#/dashboard`);
    await expectOutline('none');
    await page.locator('#app-user-menu').waitFor({ state: 'attached' });
    assert.equal(await page.locator('.lnkThemeSwitcher').count(), 0);
    await page.goto(`${server.url}/web/#/home`);
    await expectOutline(BLUE);
});

test('the user menu has the entry and works with the keyboard', async () => {
    await addUser(server, 'rosa');
    await open({ user: 'rosa' });
    const avatar = page.locator('[aria-controls="app-user-menu"]');
    await avatar.focus();
    await page.keyboard.press('Enter');
    const entries = page.locator('#app-user-menu [role=menuitem]');
    await entries.first().waitFor();
    assert.deepEqual((await entries.allInnerTexts()).filter(text => text !== 'Jellyfin Enhanced').slice(0, 3), ['Profil', 'Einstellungen', 'Themes']);
    for (let i = 0; i < 5 && await page.evaluate(() => document.activeElement.innerText) !== 'Themes'; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.getByLabel('Server-Standard').waitFor();
    await page.locator('#app-user-menu').waitFor({ state: 'hidden' });
    // The closing menu must not take the focus away.
    assert.equal(await page.evaluate(() => document.activeElement.id), 'themeSwitcherPanel');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    assert.match(page.url(), /#\/home/);
    assert.equal(await avatar.evaluate(element => element === document.activeElement), true);
    await page.goto(`${server.url}/web/#/mypreferencesmenu`);
    await page.locator('.lnkDisplayPreferences').waitFor();
    assert.equal(await page.locator('#myPreferencesMenuPage .lnkThemeSwitcher').count(), 0);
});

test('layouts without a user menu have the entry in the settings', async () => {
    await open({ user: 'admin' });
    for (const layout of ['tv', 'desktop-legacy']) {
        await page.evaluate(layout => localStorage.setItem('layout', layout), layout);
        await page.goto(`${server.url}/web/#/mypreferencesmenu`);
        await page.reload();
        await page.locator('#myPreferencesMenuPage .lnkThemeSwitcher').click();
        await page.getByRole('dialog').getByRole('button', { name: 'Theme hinzufügen' }).waitFor();
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({ state: 'detached' });
    }
    // Admins can open other users' settings. The entry is only in their own.
    const { body: users } = await request(server, server.admin, 'GET', '/Users');
    await page.goto(`${server.url}/web/#/mypreferencesmenu?userId=${users.find(u => u.Name === 'rosa').Id}`);
    await page.reload();
    await page.locator('.lnkDisplayPreferences').waitFor();
    assert.equal(await page.locator('.lnkThemeSwitcher').count(), 0);
});

test('typing never triggers shortcuts of other plugins', async () => {
    await open({ user: 'admin' });
    // Like Jellyfin Enhanced: listens first, and only sees the shielded host instead of the text field.
    await page.evaluate(() => document.addEventListener('keydown', () => {
        if (!['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) location.hash = '#/home';
    }, true));
    const type = async () => {
        await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
        for (const label of ['Name', 'CSS']) {
            await page.getByLabel(label, { exact: true }).pressSequentially('Dd /');
            assert.equal(await page.getByLabel(label, { exact: true }).inputValue(), 'Dd /');
        }
    };
    await openPanel();
    await type();
    assert.match(page.url(), /mypreferencesmenu/);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await type();
    assert.match(page.url(), /configurationpage/);
});

test('works on a phone and with arrow keys', async () => {
    await addUser(server, 'jana');
    await open({ user: 'jana', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await openPanel();
    const box = await page.getByRole('dialog').boundingBox();
    assert.equal(box.width, 390);
    await page.getByLabel('Server-Standard').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.getByLabel('Server-Standard').isChecked(), true);
    await page.keyboard.press('Enter');
    await expectOutline(BLUE);
    await page.goBack();
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.match(page.url(), /mypreferencesmenu/);
});

test('a shared theme with a screenshot can be picked', async () => {
    await request(server, server.admin, 'POST', '/ThemeSwitcher/Themes', { Name: 'Mit Bild', Url: 'https://github.com/test/theme/blob/main/a.css', IsShared: true });
    await addUser(server, 'nora');
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
        await open({ user: 'nora', viewport });
        await openPanel();
        await page.locator('.screenshot').waitFor();
        await page.getByLabel('Mit Bild').check();
        await expectOutline(GREEN);
        await page.getByLabel('Server-Standard').check();
        await expectOutline(RED);
        await context.close();
    }
});

test('admin adds an extra and a preview image, users switch the extra', async () => {
    await open({ user: 'admin' });
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await page.getByRole('button', { name: 'Theme hinzufügen' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Mit Zusatz');
    await page.getByLabel('CSS', { exact: true }).fill('body { --x: 1; }');
    await page.getByText('Zusätze und Vorschaubild').click();
    await page.getByRole('button', { name: 'Zusatz hinzufügen' }).click();
    await page.locator('fieldset').getByLabel('Name').fill('Grüner Rahmen');
    await page.getByLabel('Import-Link oder CSS').fill(LINK);
    await page.getByLabel('Link zu einem Vorschaubild').fill('https://cdn.jsdelivr.net/gh/test/theme@main/img/movies.png');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await page.locator('.screenshot[src$="movies.png"]').waitFor();
    await page.getByRole('button', { name: 'Mit Zusatz bearbeiten' }).click();
    assert.equal(await page.getByLabel('Import-Link oder CSS').inputValue(), `@import url("${LINK}");`);
    await context.close();

    await addUser(server, 'olaf');
    await open({ user: 'olaf' });
    await openPanel();
    assert.equal(await page.getByLabel('Grüner Rahmen').isVisible(), false);
    await page.getByLabel('Mit Zusatz').check();
    await expectOutline('none');
    await page.getByLabel('Grüner Rahmen').check();
    await expectOutline(GREEN);
    await page.reload();
    await expectOutline(GREEN);
    await clickEntry();
    await page.getByLabel('Grüner Rahmen').uncheck();
    await expectOutline('none');
});

test('dashboard CSS becomes a theme', async () => {
    await open({ user: 'admin' });
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await page.getByRole('button', { name: 'CSS aus dem Dashboard als Theme übernehmen' }).click();
    assert.match(await page.getByLabel('CSS', { exact: true }).inputValue(), /3px solid red/);
    await page.getByRole('button', { name: 'Speichern' }).click();
    await page.getByRole('button', { name: 'Server-Theme bearbeiten' }).waitFor();
});

// Last, because it changes every page from here on.
test('CSS for all themes wins everywhere but in the dashboard', async () => {
    await open({ user: 'admin' });
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await page.getByLabel('CSS für alle Themes').fill('body { outline: 3px solid green; }');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await page.getByText('Gespeichert.').waitFor();
    await expectOutline('none');
    await page.goto(`${server.url}/web/#/home`);
    await expectOutline(GREEN);
    await context.close();

    await open({});
    await page.goto(`${server.url}/web/`);
    await page.locator('#txtManualName').waitFor({ state: 'attached' });
    await expectOutline(GREEN);
    await addUser(server, 'pia');
    await signIn('pia');
    await openPanel();
    for (const theme of ['Blau', 'Jellyfin ohne Theme', 'Server-Standard']) {
        const saved = page.waitForResponse(r => r.url().endsWith('/ThemeSwitcher/Active') && r.request().method() === 'POST');
        await page.getByLabel(theme).click();
        await saved;
        await expectOutline(GREEN);
    }
    await page.goto(`${server.url}/web/?theme=off#/home`);
    await expectOutline(RED);
});
