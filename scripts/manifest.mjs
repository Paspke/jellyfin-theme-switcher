// Adds the built version to manifest.json, the file that Jellyfin reads as a plugin repository.
// Usage: node scripts/manifest.mjs <download url of the zip> [changelog]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [ sourceUrl, changelog = '' ] = process.argv.slice(2);
if (!sourceUrl) throw new Error('The download URL is missing');

const project = readFileSync('Jellyfin.Plugin.ThemeSwitcher/Jellyfin.Plugin.ThemeSwitcher.csproj', 'utf8');
const plugin = readFileSync('Jellyfin.Plugin.ThemeSwitcher/Plugin.cs', 'utf8');
const version = /<Version>(.+)<\/Version>/.exec(project)[1];
const abi = /Include="Jellyfin\.Controller" Version="(.+?)"/.exec(project)[1];

const manifest = existsSync('manifest.json') ? JSON.parse(readFileSync('manifest.json', 'utf8')) : [ { versions: [] } ];
const versions = manifest[0].versions.filter(entry => entry.version !== version);
versions.unshift({
    version,
    changelog,
    targetAbi: `${abi}.0`,
    sourceUrl,
    checksum: createHash('md5').update(readFileSync(`dist/theme-switcher_${version}.zip`)).digest('hex'),
    timestamp: new Date().toISOString().replace(/\.\d+Z$/, 'Z')
});

writeFileSync('manifest.json', JSON.stringify([ {
    guid: /Guid\.Parse\("(.+?)"\)/.exec(plugin)[1],
    name: 'Theme Switcher',
    overview: 'Save CSS themes and switch between them in the user settings.',
    description: 'Users switch between CSS themes in their settings and save their own. Admins provide themes for all users. No more swapping custom CSS by hand.',
    owner: process.env.GITHUB_REPOSITORY_OWNER || 'local',
    category: 'General',
    imageUrl: `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY || 'Paspke/jellyfin-theme-switcher'}/main/docs/cover.png`,
    versions
} ], null, 4) + '\n');
