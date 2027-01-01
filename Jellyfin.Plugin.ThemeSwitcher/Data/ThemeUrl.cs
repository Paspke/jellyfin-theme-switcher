using System.Text.RegularExpressions;

namespace Jellyfin.Plugin.ThemeSwitcher.Data;

/// <summary>
/// Turns what people paste into a link that browsers accept as a stylesheet.
/// </summary>
public static partial class ThemeUrl
{
    /// <summary>
    /// Normalizes a pasted link.
    /// </summary>
    /// <param name="input">A plain link or a complete @import line.</param>
    /// <param name="url">The usable link.</param>
    /// <returns>True if the input is an http(s) link.</returns>
    public static bool TryNormalize(string input, out string url)
    {
        url = input.Trim();
        var import = ImportRule().Match(url);
        if (import.Success)
        {
            url = import.Groups["url"].Value.Trim();
        }

        // GitHub serves raw files as text/plain, which browsers refuse as CSS. jsDelivr serves the same file as text/css.
        var github = GitHubFile().Match(url);
        if (github.Success)
        {
            url = $"https://cdn.jsdelivr.net/gh/{github.Groups["repo"].Value}@{github.Groups["rest"].Value}";
        }

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
        {
            return false;
        }

        url = uri.AbsoluteUri;
        return true;
    }

    /// <summary>
    /// Finds the GitHub file a theme is loaded from, so that the client can show the repository's screenshots.
    /// </summary>
    /// <param name="theme">The theme.</param>
    /// <returns>The file as "owner/name/path" or "owner/name@branch/path", or null.</returns>
    public static string? FindSource(Theme theme)
    {
        var text = $"{theme.Url}\n{theme.Css}";
        var match = CdnFile().Match(text);
        if (match.Success)
        {
            return match.Groups["file"].Value;
        }

        match = PagesFile().Match(text);
        return match.Success ? $"{match.Groups["owner"].Value}/{match.Groups["file"].Value}" : null;
    }

    [GeneratedRegex("""^@import\s+(?:url\(\s*)?(?:"(?<url>[^"]+)"|'(?<url>[^']+)'|(?<url>[^"')\s]+))\s*\)?\s*;?$""", RegexOptions.IgnoreCase)]
    private static partial Regex ImportRule();

    [GeneratedRegex("""^https?://(?:github\.com/(?<repo>[^/]+/[^/]+)/(?:blob|raw)|raw\.githubusercontent\.com/(?<repo>[^/]+/[^/]+))/(?:refs/(?:heads|tags)/)?(?<rest>[^/?#]+/[^?#]+)""", RegexOptions.IgnoreCase)]
    private static partial Regex GitHubFile();

    [GeneratedRegex("""https://cdn\.jsdelivr\.net/gh/(?<file>[\w.-]+/[\w.-]+(?:@[\w.-]+)?/[^"')\s]+)""", RegexOptions.IgnoreCase)]
    private static partial Regex CdnFile();

    [GeneratedRegex("""https://(?<owner>[\w-]+)\.github\.io/(?<file>[\w.-]+/[^"')\s]+)""", RegexOptions.IgnoreCase)]
    private static partial Regex PagesFile();
}
