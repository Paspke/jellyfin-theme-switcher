// Installs the plugin the way users do: through a repository URL in the Jellyfin catalog.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, mkdtempSync, cpSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pluginImage, request, restart, startServer } from './server.mjs';

const root = new URL('..', import.meta.url).pathname;
const work = mkdtempSync(join(tmpdir(), 'theme-switcher-'));
const files = createServer((req, res) => {
    try {
        res.end(readFileSync(join(work, req.url)));
    } catch {
        res.writeHead(404).end();
    }
});
let server;
after(() => {
    files.close();
    server?.stop();
    rmSync(work, { recursive: true });
});

test('the generated manifest installs a working plugin', async () => {
    await new Promise(resolve => files.listen(0, '0.0.0.0', resolve));
    const base = `http://host.docker.internal:${files.address().port}`;
    for (const path of ['scripts', 'dist', 'Jellyfin.Plugin.ThemeSwitcher/Plugin.cs', 'Jellyfin.Plugin.ThemeSwitcher/Jellyfin.Plugin.ThemeSwitcher.csproj']) {
        cpSync(join(root, path), join(work, path), { recursive: true });
    }
    const zip = readdirSync(join(work, 'dist')).find(name => name.endsWith('.zip'));
    execFileSync('node', ['scripts/manifest.mjs', `${base}/dist/${zip}`, 'Test'], { cwd: work });

    server = await startServer({ plugin: false });
    assert.equal((await request(server, server.admin, 'GET', '/ThemeSwitcher/Themes')).status, 404);
    await request(server, server.admin, 'POST', '/Repositories', [{ Name: 'Test', Url: `${base}/manifest.json`, Enabled: true }]);
    const { status } = await request(server, server.admin, 'POST', '/Packages/Installed/Theme%20Switcher');
    assert.equal(status, 204);
    for (let i = 0; i < 40 && !/Theme Switcher/.test(server.plugins()); i++) await new Promise(resolve => setTimeout(resolve, 250));
    await restart(server);
    assert.equal((await request(server, server.admin, 'GET', '/ThemeSwitcher/Themes')).status, 200);
    assert.equal(await pluginImage(server), 'image/png');
});
