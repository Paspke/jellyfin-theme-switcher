namespace Jellyfin.Plugin.ThemeSwitcher.Data;

/// <summary>
/// An extra that users switch on or off for a theme, such as a color variant.
/// </summary>
/// <param name="Id">The option id, unique across all themes.</param>
/// <param name="Name">The display name.</param>
/// <param name="Css">The CSS text. A plain link is stored as an @import line.</param>
/// <param name="IsDefault">Whether the option is on for users who have not changed it.</param>
public sealed record ThemeOption(Guid Id, string Name, string Css, bool IsDefault);
