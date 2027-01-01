// Starts a throwaway Jellyfin in Docker with the built plugin and finishes its setup wizard.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export const PASSWORD = 'test-password';

export async function startServer({ plugin = true } = {}) {
    const folder = readdirSync(dist).find(name => name.startsWith('Theme Switcher_'));
    const image = `jellyfin/jellyfin:${process.env.JELLYFIN_VERSION || '12.4'}`;
    const id = docker('create', '--rm', '-p', '127.0.0.1::8096', '--add-host', 'host.docker.internal:host-gateway', image);
    if (plugin) {
        // Copied, not mounted: Jellyfin writes into the plugin folder.
        const work = mkdtempSync(join(tmpdir(), 'theme-switcher-'));
        // A folder with other plugins, to check that they get along.
        if (process.env.EXTRA_PLUGINS) cpSync(process.env.EXTRA_PLUGINS, join(work, 'plugins'), { recursive: true });
        cpSync(`${dist}${folder}`, join(work, 'plugins', folder), { recursive: true });
        docker('cp', join(work, 'plugins'), `${id}:/config/`);
        rmSync(work, { recursive: true });
    }
    docker('start', id);
    const server = {
        id,
        logs: () => docker('logs', id),
        plugins: () => docker('exec', id, 'ls', '/config/plugins'),
        readStore: () => docker('exec', id, 'cat', '/config/plugins/configurations/Jellyfin.Plugin.ThemeSwitcher.json'),
        writeStore: store => execFileSync('docker', ['exec', '-i', id, 'sh', '-c', 'cat > /config/plugins/configurations/Jellyfin.Plugin.ThemeSwitcher.json'], { input: JSON.stringify(store) }),
        stop: () => docker('rm', '-f', id)
    };

    try {
        await boot(server);
    } catch (error) {
        console.error(server.logs());
        server.stop();
        throw error;
    }
    return server;
}

async function boot(server) {
    server.url = `http://${docker('port', server.id, '8096').split('\n')[0]}`;
    await waitUntilReady(server);
    const post = (path, body) => request(server, null, 'POST', path, body);
    await post('/Startup/Configuration', { UICulture: 'de', MetadataCountryCode: 'DE', PreferredMetadataLanguage: 'de' });
    await request(server, null, 'GET', '/Startup/User');
    await post('/Startup/User', { Name: 'admin', Password: PASSWORD });
    await post('/Startup/Complete');
    server.admin = await login(server, 'admin');
}

async function waitUntilReady(server) {
    for (let i = 0; i < 90; i++) {
        const ready = await fetch(`${server.url}/Startup/Configuration`).then(r => r.ok && r.headers.get('content-type')?.includes('json'), () => false);
        if (ready) return;
        await sleep(500);
    }
    throw new Error('Jellyfin did not start');
}

export async function restart(server) {
    docker('restart', '-t', '5', server.id);
    server.url = `http://${docker('port', server.id, '8096').split('\n')[0]}`;
    for (let i = 0; i < 90; i++) {
        if (await fetch(`${server.url}/health`).then(async r => r.ok && await r.text() === 'Healthy', () => false)) return;
        await sleep(500);
    }
    throw new Error('Jellyfin did not restart');
}

/** Returns the content type of the image that the dashboard shows for the plugin. */
export async function pluginImage(server) {
    const { body } = await request(server, server.admin, 'GET', '/Plugins');
    const plugin = body.find(entry => entry.Name === 'Theme Switcher');
    if (!plugin.HasImage) return null;
    const response = await fetch(`${server.url}/Plugins/${plugin.Id}/${plugin.Version}/Image`);
    return response.ok ? response.headers.get('content-type') : null;
}

/** Returns { status, body }. */
export async function request(server, session, method, path, body) {
    const token = session?.token ? `, Token="${session.token}"` : '';
    const response = await fetch(server.url + path, {
        method,
        headers: {
            Authorization: `MediaBrowser Client="test", Device="test", DeviceId="test-${session?.name}", Version="1"${token}`,
            ...(body && { 'Content-Type': 'application/json' })
        },
        body: body && JSON.stringify(body)
    });
    const text = await response.text();
    return { status: response.status, body: text && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
}

export async function login(server, name) {
    const { status, body } = await request(server, { name }, 'POST', '/Users/AuthenticateByName', { Username: name, Pw: PASSWORD });
    if (status !== 200) throw new Error(`Login of ${name} failed with ${status}`);
    return { name, id: body.User.Id, token: body.AccessToken };
}

export async function addUser(server, name) {
    await request(server, server.admin, 'POST', '/Users/New', { Name: name, Password: PASSWORD });
    return login(server, name);
}
