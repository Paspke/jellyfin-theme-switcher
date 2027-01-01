// Creates the images in docs/. Starts a demo server with the open movies of the Blender Foundation (CC BY),
// so that no copyrighted artwork ends up in this repository. Needs the built plugin: npm run build
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PASSWORD, addUser, request, startServer } from '../tests/server.mjs';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const gh = 'https://cdn.jsdelivr.net/gh/';
const IMAGES = 'https://screenshots.test/';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const MOVIES = ['Elephants Dream (2006)', 'Big Buck Bunny (2008)', 'Sintel (2010)', 'Tears of Steel (2012)', 'Glass Half (2015)',
    'Cosmos Laundromat (2015)', 'Agent 327 Operation Barbershop (2017)', 'Spring (2019)', 'Coffee Run (2020)',
    'Sprite Fright (2021)', 'Charge (2022)', 'Wing It! (2023)'];

const THEMES = {
    'omafin-gruvbox': { Name: 'Omafin Gruvbox', Url: `${gh}Paspke/omafin@v1.0.0/themes/gruvbox/omafin-gruvbox.css` },
    'omafin-tokyo-night': { Name: 'Omafin Tokyo Night', Url: `${gh}Paspke/omafin@v1.0.0/themes/tokyo-night/omafin-tokyo-night.css` },
    glassly: { Name: 'Glassly', Url: `${gh}Paspke/glassly@main/theme/glassly.css` },
    elegantfin: {
        Name: 'ElegantFin',
        Url: `${gh}lscambo13/ElegantFin@main/Theme/ElegantFin-jellyfin-theme-build-latest-minified.css`,
        Options: [
            { Name: 'Jellyfin 12 layout', Css: `${gh}mihaif7/elegantfin-jf12@main/Theme/ElegantFin-jf12-modern-latest.css`, IsDefault: true },
            { Name: 'Media Bar support', Css: `${gh}lscambo13/ElegantFin@main/Theme/assets/add-ons/media-bar-plugin-support-latest-min.css` }
        ]
    },
    abyss: { Name: 'Abyss', Url: `${gh}AumGupta/abyss-jellyfin@main/abyss.css` },
    jellyfish: { Name: 'Jellyfish', Url: `${gh}n00bcodr/jellyfish@main/theme.css` },
    neutralfin: { Name: 'NeutralFin', Url: `${gh}KartoffelChipss/NeutralFin@latest/theme/neutralfin-minified.css` },
    netflin: { Name: 'Netflin', Url: `${gh}ahza-code/Netflin@latest/Theme/Netflin.min.css` },
    catppuccin: { Name: 'Catppuccin Mocha', Css: '@import url("https://jellyfin.catppuccin.com/theme.css");\n@import url("https://jellyfin.catppuccin.com/catppuccin-mocha.css");' }
};

const server = await startServer();
const browser = await chromium.launch();
const post = (path, body) => request(server, server.admin, 'POST', path, body);

try {
    mkdirSync(`${docs}themes`, { recursive: true });
    const { body: config } = await request(server, server.admin, 'GET', '/System/Configuration');
    await post('/System/Configuration', { ...config, ServerName: 'Jellyfin' });
    await createLibrary();
    await Promise.all(Object.values(THEMES).map(async theme => {
        theme.Id = (await post('/ThemeSwitcher/Themes', { ...theme, IsShared: true })).body.Id;
    }));
    // One user per theme, so that several pages can be captured at once.
    const names = Object.keys(THEMES);
    await Promise.all([1, 2, 3].map(async () => {
        while (names.length) await captureTheme(names.shift());
    }));
    // The themes' own screenshots show commercial movies, so the settings use the ones just taken.
    for (const [name, theme] of Object.entries(THEMES)) {
        const { body } = await request(server, server.admin, 'GET', `/ThemeSwitcher/Themes/${theme.Id}`);
        await post(`/ThemeSwitcher/Themes/${theme.Id}`, { ...body, Image: `${IMAGES}${name}.jpg` });
    }
    await Promise.all([captureSettings(), captureDashboard()]);
} finally {
    await browser.close();
    server.stop();
}

async function createLibrary() {
    const run = script => execFileSync('docker', ['exec', server.id, 'sh', '-c', script]);
    run('mkdir -p /demo && /usr/lib/jellyfin-ffmpeg/ffmpeg -v error -f lavfi -i color=black:s=320x180:r=1 -t 600 -c:v libx264 /demo/blank.mp4');
    run(MOVIES.map(movie => `mkdir -p "/media/movies/${movie}" && cp /demo/blank.mp4 "/media/movies/${movie}/${movie}.mp4"`).join(' && '));
    await post('/Library/VirtualFolders?name=Movies&collectionType=movies&refreshLibrary=true', {
        LibraryOptions: { PathInfos: [{ Path: '/media/movies' }], PreferredMetadataLanguage: 'en', MetadataCountryCode: 'US' }
    });
    let items = [];
    for (let i = 0; i < 60; i++) {
        items = (await request(server, server.admin, 'GET', '/Items?recursive=true&includeItemTypes=Movie&fields=ProviderIds')).body.Items;
        if (items.length === MOVIES.length && items.every(item => item.ImageTags.Primary)) break;
        await sleep(1000);
    }
    console.log('movies:', items.map(item => `${item.Name} ${item.ProviderIds.Tmdb} ${Object.keys(item.ImageTags)} ${item.BackdropImageTags.length}`));
}

/** Adds a user with a few started movies. */
async function addViewer(name, theme) {
    const demo = await addUser(server, name);
    await request(server, demo, 'POST', '/ThemeSwitcher/Active', { ThemeId: theme.Id });
    const { body } = await request(server, demo, 'GET', '/Items?recursive=true&includeItemTypes=Movie&sortBy=SortName');
    const started = ['Spring', 'Sprite Fright', 'Charge', 'Sintel'];
    for (const [index, name] of started.entries()) {
        const item = body.Items.find(entry => entry.Name === name);
        if (item) await request(server, demo, 'POST', `/UserItems/${item.Id}/UserData`, { PlaybackPositionTicks: (index + 2) * 10 ** 9, LastPlayedDate: new Date().toISOString() });
    }
}

async function signIn(user, viewport) {
    const context = await browser.newContext({ locale: 'en-US', viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.route(`${IMAGES}**`, route => route.fulfill({ path: `${docs}themes/${route.request().url().slice(IMAGES.length)}` }));
    await page.goto(`${server.url}/web/`);
    await page.locator('#txtManualName').fill(user);
    await page.locator('#txtManualPassword').fill(PASSWORD);
    await page.locator('.manualLoginForm button[type=submit]').click();
    await page.waitForURL(/#\/home/);
    await page.mouse.move(0, 0);
    return page;
}

function save(page, name) {
    return page.screenshot({ path: `${docs}${name}.jpg`, type: 'jpeg', quality: 82 });
}

async function captureTheme(name) {
    await addViewer(name, THEMES[name]);
    const page = await signIn(name, { width: 1440, height: 810 });
    // The server creates the small images on the first visit.
    await page.waitForTimeout(3000);
    await page.reload();
    await page.waitForTimeout(2000);
    await page.waitForFunction(() => {
        const images = [...document.querySelectorAll('.cardImageContainer')].filter(image => {
            const box = image.getBoundingClientRect();
            return box.width && box.top < innerHeight && box.left < innerWidth && box.right > 0;
        });
        return images.length > 8 && images.every(image => image.style.backgroundImage && !image.matches('.lazy-hidden'));
    });
    await page.waitForTimeout(1500);
    await save(page, `themes/${name}`);
    await page.context().close();
}

async function captureSettings() {
    await addViewer('demo', THEMES.elegantfin);
    const page = await signIn('demo', { width: 1440, height: 900 });
    await page.waitForTimeout(1500);
    await page.goto(`${server.url}/web/#/home`);
    await page.locator('[aria-controls="app-user-menu"]').click();
    await page.locator('#app-user-menu .lnkThemeSwitcher').click();
    await page.waitForTimeout(4000);
    await save(page, 'settings');
    await page.context().close();
}

async function captureDashboard() {
    const page = await signIn('admin', { width: 1440, height: 900 });
    await page.waitForTimeout(1500);
    await page.goto(`${server.url}/web/#/configurationpage?name=ThemeSwitcher`);
    await page.waitForTimeout(4000);
    await save(page, 'dashboard');
    await page.getByRole('button', { name: 'Edit ElegantFin' }).click();
    await page.getByLabel('Name', { exact: true }).first().blur();
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: 1440, height: 1570 });
    await save(page, 'editor');
    await page.context().close();
}
