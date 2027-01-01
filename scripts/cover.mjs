// Draws docs/cover.png, the image that Jellyfin shows for the plugin: one page cut into several themes.
// Logos, colors and library images are taken from the Omafin and Glassly themes.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const WIDTH = 1280;
const HEIGHT = 720;
const SLANT = 110;
const OMAFIN = 'https://cdn.jsdelivr.net/gh/Paspke/omafin@v1.0.0/themes';
const GLASSLY = 'https://cdn.jsdelivr.net/gh/Paspke/glassly@main';

const omafin = (name, back) => ({
    css: `${OMAFIN}/${name}/omafin-${name}.css`,
    logo: `${OMAFIN}/${name}/logo.svg`,
    logoHeight: 46,
    back
});

const THEMES = [
    omafin('gruvbox', '#282828'),
    {
        css: `${GLASSLY}/theme/glassly.css`,
        logo: `${GLASSLY}/assets/logo/glassly-logo.svg`,
        logoHeight: 74,
        back: '#11142a',
        name: '<linearGradient id="ID" x2="1" y2="1"><stop stop-color="#62e6ff"/><stop offset=".42" stop-color="#6f7bff"/><stop offset=".72" stop-color="#a45cf6"/><stop offset="1" stop-color="#ff7ab8"/></linearGradient>'
    },
    omafin('catppuccin-latte', '#eff1f5'),
    omafin('tokyo-night', '#1a1b26')
];

const load = async url => {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response;
};
const dataUrl = async (url, type) => `data:${type};base64,${Buffer.from(await (await load(url)).arrayBuffer()).toString('base64')}`;

/** The image that a theme's CSS sets for a type of library. */
function libraryImage(css, type) {
    const rule = new RegExp(`\\[data-collectiontype="?${type}"?\\]\\)? \\.cardImageContainer\\s*\\{[^}]*?url\\("?(data:image/webp;base64,[^")]+)`).exec(css);
    if (!rule) throw new Error(`No image for ${type}`);
    return rule[1];
}

const left = index => index ? index * WIDTH / THEMES.length : 0;

async function slice({ css, logo, logoHeight, back, name }, index) {
    const [ styles, logoUrl, logoSource ] = await Promise.all([
        load(css).then(response => response.text()), dataUrl(logo, 'image/svg+xml'), load(logo).then(response => response.text())
    ]);
    // Omafin's logo has the color bands of its theme, so the name gets the same ones.
    const gradient = (name || /<linearGradient.*?<\/linearGradient>/s.exec(logoSource)[0]
        .replace(/gradientUnits="[^"]*"|[xy][12]="[^"]*"/g, '').replace('<linearGradient', '<linearGradient x2="0" y2="1"'))
        .replace(/ id="[^"]*"/, ` id="name${index}"`);
    const middle = (left(index) + left(index + 1)) / 2 + SLANT * (index === THEMES.length - 1 ? 0.1 : 0.35);
    // Every slice reaches to the right border and is covered by the next one, which leaves no gaps between them.
    const start = index ? left(index) : -SLANT;
    const points = [ [start + SLANT / 2, 0], [WIDTH, 0], [WIDTH, HEIGHT], [start - SLANT / 2, HEIGHT] ];
    return `<defs>${gradient}<clipPath id="slice${index}"><polygon points="${points.join(' ')}"/></clipPath></defs>
        <g clip-path="url(#slice${index})">
            <rect width="${WIDTH}" height="${HEIGHT}" fill="${back}"/>
            <image href="${logoUrl}" x="${middle - 120}" y="${128 - logoHeight / 2}" width="240" height="${logoHeight}"/>
            ${['movies', 'tvshows', 'music'].map((type, card) => `<image href="${libraryImage(styles, type)}" x="${80 + card * 380}" y="196" width="360" height="203" preserveAspectRatio="xMidYMid slice" clip-path="url(#card${card})"/>`).join('')}
            <text x="640" y="560" text-anchor="middle" font-size="150" font-weight="800" letter-spacing="-4" fill="url(#name${index})">Theme Switcher</text>
        </g>`;
}

const [ font, ...slices ] = await Promise.all([ dataUrl(`${GLASSLY}/assets/fonts/Figtree.ttf`, 'font/ttf'), ...THEMES.map(slice) ]);
const cards = [0, 1, 2].map(card => `<clipPath id="card${card}"><rect x="${80 + card * 380}" y="196" width="360" height="203" rx="18"/></clipPath>`);

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await tab.setContent(`<style>@font-face{font-family:Figtree;src:url(${font});font-weight:300 900}body{margin:0;font-family:Figtree}svg{display:block}</style>
    <svg width="${WIDTH}" height="${HEIGHT}"><defs>${cards.join('')}</defs>${slices.join('')}</svg>`);
await tab.evaluate(() => document.fonts.ready);
await tab.screenshot({ path: fileURLToPath(new URL('../docs/cover.png', import.meta.url)) });
await browser.close();
