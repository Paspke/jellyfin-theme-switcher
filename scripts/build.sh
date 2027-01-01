#!/bin/sh
# Builds the plugin. Uses the local .NET 10 SDK, or Docker if there is none.
# Result: dist/theme-switcher_<version>.zip
set -eu
cd "$(dirname "$0")/.."
project=Jellyfin.Plugin.ThemeSwitcher
version=$(sed -n 's:.*<Version>\(.*\)</Version>.*:\1:p' $project/$project.csproj)

rm -rf dist
if dotnet --list-sdks 2>/dev/null | grep -q '^10\.'; then
    dotnet publish $project -c Release -o dist/build
else
    docker run --rm -v "$PWD":/src -v theme-switcher-nuget:/root/.nuget -w /src \
        mcr.microsoft.com/dotnet/sdk:10.0 dotnet publish $project -c Release -o dist/build
fi

mkdir -p "dist/Theme Switcher_$version"
cp dist/build/$project.dll docs/cover.png "dist/Theme Switcher_$version/"
# Without this file Jellyfin cannot tell which of two manually copied versions is newer.
guid=$(sed -n 's/.*Guid.Parse("\(.*\)").*/\1/p' $project/Plugin.cs)
abi=$(sed -n 's/.*Include="Jellyfin.Controller" Version="\([^"]*\)".*/\1/p' $project/$project.csproj)
cat > "dist/Theme Switcher_$version/meta.json" <<EOF
{
  "guid": "$guid",
  "name": "Theme Switcher",
  "version": "$version",
  "targetAbi": "$abi.0",
  "category": "General",
  "overview": "Save CSS themes and switch between them in the user settings.",
  "description": "Save CSS themes, switch between them in the user settings and share them with all users.",
  "owner": "",
  "changelog": "",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "status": "Active",
  "autoUpdate": true,
  "imagePath": "cover.png",
  "assemblies": []
}
EOF
(cd "dist/Theme Switcher_$version" && zip -q -X "../theme-switcher_$version.zip" $project.dll cover.png meta.json)
echo "dist/theme-switcher_$version.zip"
