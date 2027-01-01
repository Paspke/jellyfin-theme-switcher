import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addUser, pluginImage, request, restart, startServer } from './server.mjs';

let server, admin, anna, ben;
const as = (session, method, path, body) => request(server, session, method, `/ThemeSwitcher/${path}`, body);
const names = async session => (await as(session, 'GET', 'Themes')).body.Themes.map(t => t.Name);

before(async () => {
    server = await startServer();
    admin = server.admin;
    anna = await addUser(server, 'anna');
    ben = await addUser(server, 'ben');
});
after(() => server?.stop());

test('the dashboard shows the cover', async () => {
    assert.equal(await pluginImage(server), 'image/png');
});

test('index page gets the script, other files do not', async () => {
    for (const path of ['/web/', '/web/index.html']) {
        const response = await fetch(server.url + path, { headers: { 'If-Modified-Since': new Date().toUTCString() } });
        const html = await response.text();
        assert.equal(response.status, 200);
        // Other plugins may add an ETag. The page must still never be answered from an old browser cache.
        const again = await fetch(server.url + path, { headers: { 'If-None-Match': response.headers.get('etag') ?? '"x"' } });
        assert.equal(again.status, 200);
        assert.match(html, /<script src="\.\.\/ThemeSwitcher\/client\.js\?v=\w+"><\/script>.*<\/body>/s);
        const src = /\.\.(\/ThemeSwitcher\/client\.js\?v=\w+)/.exec(html)[1];
        const script = await fetch(server.url + src);
        assert.match(script.headers.get('content-type'), /javascript/);
        assert.match(script.headers.get('cache-control'), /immutable/);
    }
    const config = await fetch(`${server.url}/web/config.json`);
    assert.doesNotMatch(await config.text(), /ThemeSwitcher/);
});

test('everything but the script needs a login', async () => {
    for (const [method, path] of [['GET', 'Themes'], ['GET', 'Active'], ['POST', 'Themes'], ['POST', 'Active'], ['POST', 'Preview']]) {
        assert.equal((await as(null, method, path, method === 'POST' ? {} : undefined)).status, 401, `${method} ${path}`);
    }
});

test('private themes stay private', async () => {
    const { body: theme } = await as(anna, 'POST', 'Themes', { Name: 'Annas', Css: 'body{}' });
    assert.deepEqual(await names(anna), ['Annas']);
    assert.deepEqual(await names(ben), []);
    assert.deepEqual(await names(admin), []);
    for (const other of [ben, admin]) {
        assert.equal((await as(other, 'GET', `Themes/${theme.Id}`)).status, 404);
        assert.equal((await as(other, 'POST', `Themes/${theme.Id}`, { Name: 'x', Css: 'x' })).status, 404);
        assert.equal((await as(other, 'DELETE', `Themes/${theme.Id}`)).status, 404);
        assert.equal((await as(other, 'POST', 'Active', { ThemeId: theme.Id })).status, 404);
    }
    await as(anna, 'DELETE', `Themes/${theme.Id}`);
});

test('only admins can share or change shared themes', async () => {
    assert.equal((await as(anna, 'POST', 'Themes', { Name: 'x', Css: 'x', IsShared: true })).status, 403);
    const { body: own } = await as(anna, 'POST', 'Themes', { Name: 'x', Css: 'x' });
    assert.equal((await as(anna, 'POST', `Themes/${own.Id}`, { Name: 'x', Css: 'x', IsShared: true })).status, 403);
    await as(anna, 'DELETE', `Themes/${own.Id}`);

    const { body: shared } = await as(admin, 'POST', 'Themes', { Name: 'Shared', Css: 'a{}', IsShared: true });
    assert.deepEqual(await names(anna), ['Shared']);
    assert.equal((await as(anna, 'GET', 'Themes')).body.Themes[0].CanEdit, false);
    assert.equal((await as(anna, 'POST', `Themes/${shared.Id}`, { Name: 'x', Css: 'x' })).status, 403);
    assert.equal((await as(anna, 'DELETE', `Themes/${shared.Id}`)).status, 403);

    // A selection ends when the theme is no longer shared.
    assert.equal((await as(anna, 'POST', 'Active', { ThemeId: shared.Id })).body.Theme.Css, 'a{}');
    await as(admin, 'POST', `Themes/${shared.Id}`, { Name: 'Shared', Css: 'a{}', IsShared: false });
    assert.equal((await as(anna, 'GET', 'Active')).body.Theme ?? null, null);
    await as(admin, 'DELETE', `Themes/${shared.Id}`);
});

test('links are checked and made usable', async () => {
    const cases = {
        'https://github.com/u/r/blob/main/dist/a.css': 'https://cdn.jsdelivr.net/gh/u/r@main/dist/a.css',
        'https://raw.githubusercontent.com/u/r/refs/heads/main/a.css': 'https://cdn.jsdelivr.net/gh/u/r@main/a.css',
        'https://raw.githubusercontent.com/u/r/main/a.css': 'https://cdn.jsdelivr.net/gh/u/r@main/a.css',
        '@import url("https://example.org/a.css");': 'https://example.org/a.css',
        "@import 'https://example.org/a.css'": 'https://example.org/a.css',
        '@import url(https://example.org/a.css)': 'https://example.org/a.css',
        '@import url("https://example.org/a(1).css");': 'https://example.org/a(1).css',
        ' https://example.org/a.css?x=1 ': 'https://example.org/a.css?x=1'
    };
    for (const [input, expected] of Object.entries(cases)) {
        assert.equal((await as(anna, 'POST', 'Preview', { Url: input })).body.Url, expected);
    }
    for (const input of ['javascript:alert(1)', 'data:text/css,a{}', 'a.css', 'file:///etc/passwd']) {
        const { status, body } = await as(anna, 'POST', 'Preview', { Url: input });
        assert.deepEqual([status, body.Code], [400, 'Url'], input);
    }
});

test('invalid themes are refused with a reason', async () => {
    const code = async body => (await as(anna, 'POST', 'Themes', body)).body.Code;
    assert.equal(await code({ Name: ' ', Css: 'a' }), 'Name');
    assert.equal(await code({ Name: 'x'.repeat(101), Css: 'a' }), 'Name');
    assert.equal(await code({ Name: 'x' }), 'Empty');
    assert.equal(await code({ Name: 'x', Css: 'a'.repeat(1024 * 1024 + 1) }), 'TooLarge');
    assert.deepEqual(await names(anna), []);
});

test('themes survive a restart, and a deleted user leaves nothing behind', async () => {
    const { body: shared } = await as(admin, 'POST', 'Themes', { Name: 'Ümläut', Css: 'a::after{content:"ä"}', IsShared: true });
    const { body: own } = await as(ben, 'POST', 'Themes', { Name: 'Bens', Css: 'b{}' });
    await as(ben, 'POST', 'Active', { ThemeId: own.Id });
    await as(anna, 'POST', 'Active', { ThemeId: shared.Id });
    await restart(server);
    assert.equal((await as(anna, 'GET', 'Active')).body.Theme.Css, 'a::after{content:"ä"}');
    assert.deepEqual(await names(ben), ['Bens', 'Ümläut']);

    await request(server, admin, 'DELETE', `/Users/${ben.id}`);
    assert.doesNotMatch(server.readStore(), /Bens/);
    assert.match(server.readStore(), /"Name": "\\u00DCml/);
});

test('plain Jellyfin can be selected but not changed', async () => {
    const plain = '00000000-0000-0000-0000-000000000001';
    const { body } = await as(anna, 'POST', 'Active', { ThemeId: plain });
    assert.deepEqual([body.Theme.Url ?? null, body.Theme.Css ?? null], [null, null]);
    assert.equal((await as(admin, 'POST', `Themes/${plain}`, { Name: 'x', Css: 'x' })).status, 404);
    assert.equal((await as(admin, 'DELETE', `Themes/${plain}`)).status, 404);
});

test('several import lines in the link field become CSS', async () => {
    const lines = '@import url("https://a.test/1.css"); @import url("https://a.test/2.css");';
    const { body } = await as(anna, 'POST', 'Preview', { Url: lines, Css: 'a{}' });
    assert.equal(body.Url ?? null, null);
    assert.equal(body.Css, `${lines}\na{}`);
});

test('the GitHub file of a theme is found', async () => {
    const cases = [
        [{ Url: 'https://github.com/u/r/blob/main/a.css' }, 'u/r@main/a.css'],
        [{ Url: 'https://cdn.jsdelivr.net/gh/u/r/a.css' }, 'u/r/a.css'],
        [{ Url: 'https://u.github.io/r/a.css' }, 'u/r/a.css'],
        [{ Css: '/* x */ @import url("https://cdn.jsdelivr.net/gh/u/r@v1.2/a.css");' }, 'u/r@v1.2/a.css'],
        [{ Url: 'https://example.org/a.css' }, null]
    ];
    for (const [theme, expected] of cases) {
        const { body } = await as(anna, 'POST', 'Themes', { Name: 'Repo', ...theme });
        const item = (await as(anna, 'GET', 'Themes')).body.Themes.find(t => t.Id === body.Id);
        assert.equal(item.Source ?? null, expected);
        await as(anna, 'DELETE', `Themes/${body.Id}`);
    }
});

test('options: defaults, own choices and clean-up', async () => {
    const extras = async (session) => (await as(session, 'GET', 'Active')).body.Theme.Extras;
    const input = { Name: 'Zusätze', Css: 'a{}', IsShared: true, Options: [
        { Name: 'An', Css: 'https://github.com/u/r/blob/main/on.css', IsDefault: true },
        { Name: 'Aus', Css: 'b{}' }
    ] };
    const { body: theme } = await as(admin, 'POST', 'Themes', input);
    const [on, off] = theme.Options;
    const link = '@import url("https://cdn.jsdelivr.net/gh/u/r@main/on.css");';
    await as(anna, 'POST', 'Active', { ThemeId: theme.Id });
    await as(admin, 'POST', 'Active', { ThemeId: theme.Id });
    assert.deepEqual(await extras(anna), [link]);

    await as(anna, 'POST', 'Options', { ThemeId: theme.Id, OptionId: on.Id, IsEnabled: false });
    await as(anna, 'POST', 'Options', { ThemeId: theme.Id, OptionId: off.Id, IsEnabled: true });
    assert.deepEqual(await extras(anna), ['b{}']);
    assert.deepEqual(await extras(admin), [link]);

    // Choices survive an edit. Removed options take theirs along.
    await as(admin, 'POST', `Themes/${theme.Id}`, { ...input, Options: [{ Id: off.Id, Name: 'Neu', Css: 'c{}' }] });
    assert.deepEqual(await extras(anna), ['c{}']);
    assert.doesNotMatch(server.readStore(), new RegExp(on.Id.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')));

    assert.equal((await as(anna, 'POST', 'Options', { ThemeId: theme.Id, OptionId: on.Id, IsEnabled: true })).status, 404);
    for (const option of [{ Name: '', Css: 'a{}' }, { Name: 'x', Css: '' }, { Name: 'x', Css: 'nonsense' }]) {
        assert.equal((await as(admin, 'POST', `Themes/${theme.Id}`, { ...input, Options: [option] })).body.Code, 'Option');
    }
    await as(admin, 'DELETE', `Themes/${theme.Id}`);
});

test('preview image links are checked and rewritten', async () => {
    const save = Image => as(anna, 'POST', 'Themes', { Name: 'Bild', Css: 'a{}', Image });
    const { body } = await save('https://github.com/u/r/blob/main/a.png');
    assert.equal(body.Image, 'https://cdn.jsdelivr.net/gh/u/r@main/a.png');
    assert.equal((await save('javascript:alert(1)')).body.Code, 'Image');
    await as(anna, 'DELETE', `Themes/${body.Id}`);
});

test('CSS for all themes: only admins change it, everyone gets it', async () => {
    const page = async () => (await fetch(`${server.url}/web/`)).text();
    assert.doesNotMatch(await page(), /common\.css/);
    assert.equal((await as(anna, 'GET', 'Common')).status, 403);
    assert.equal((await as(anna, 'POST', 'Common', { Css: 'x{}' })).status, 403);
    await as(admin, 'POST', 'Common', { Css: 'a::after{content:"ä"}' });
    const src = /\.\.(\/ThemeSwitcher\/common\.css\?v=\w+)/.exec(await page())[1];
    const css = await fetch(server.url + src);
    assert.match(css.headers.get('content-type'), /^text\/css/);
    assert.match(css.headers.get('cache-control'), /immutable/);
    assert.equal(await css.text(), 'a::after{content:"ä"}');
    await as(admin, 'POST', 'Common', { Css: '' });
    assert.doesNotMatch(await page(), /common\.css/);
});

test('themes from version 1.0 still work', async () => {
    const id = '11111111-2222-3333-4444-555555555555';
    const dashed = anna.id.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
    await server.writeStore({
        Themes: [{ Id: id, Name: 'Alt', Url: null, Css: 'old{}', OwnerId: dashed, IsShared: true }],
        Selections: { [dashed]: id }
    });
    await restart(server);
    assert.deepEqual(await names(anna), ['Alt']);
    assert.equal((await as(anna, 'GET', 'Active')).body.Theme.Css, 'old{}');
    assert.equal((await as(admin, 'POST', `Themes/${id}`, { Name: 'Alt', Css: 'new{}', IsShared: true, Options: [{ Name: 'x', Css: 'x{}' }] })).status, 200);
});
