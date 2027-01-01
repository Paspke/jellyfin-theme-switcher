namespace Jellyfin.Plugin.ThemeSwitcher.Api;

/// <summary>A theme as sent by the client.</summary>
/// <param name="Name">The display name.</param>
/// <param name="Url">The stylesheet link.</param>
/// <param name="Css">The CSS text.</param>
/// <param name="Image">A link to a preview image.</param>
/// <param name="IsShared">Whether every user can select the theme.</param>
/// <param name="Options">The extras users can switch.</param>
public sealed record ThemeInput(string? Name, string? Url, string? Css, string? Image, bool IsShared, IReadOnlyList<OptionInput>? Options);

/// <summary>A theme option as sent by the client.</summary>
/// <param name="Id">The id of an existing option, or null for a new one.</param>
/// <param name="Name">The display name.</param>
/// <param name="Css">CSS text, an @import line or a plain link.</param>
/// <param name="IsDefault">Whether the option is on for users who have not changed it.</param>
public sealed record OptionInput(Guid? Id, string? Name, string? Css, bool IsDefault);

/// <summary>A theme in the selection list, without its CSS.</summary>
/// <param name="Id">The theme id.</param>
/// <param name="Name">The display name.</param>
/// <param name="IsShared">Whether every user can select the theme.</param>
/// <param name="CanEdit">Whether the current user can change the theme.</param>
/// <param name="Image">A link to a preview image, or null.</param>
/// <param name="Source">The GitHub file the theme is loaded from, as "owner/name@branch/path", or null.</param>
/// <param name="Options">The extras the user can switch.</param>
public sealed record ThemeListItem(Guid Id, string Name, bool IsShared, bool CanEdit, string? Image, string? Source, IReadOnlyList<OptionListItem> Options);

/// <summary>A theme option in the selection list.</summary>
/// <param name="Id">The option id.</param>
/// <param name="Name">The display name.</param>
/// <param name="IsEnabled">Whether the option is on for the current user.</param>
public sealed record OptionListItem(Guid Id, string Name, bool IsEnabled);

/// <summary>Everything the theme panel needs.</summary>
/// <param name="IsAdmin">Whether the current user can share themes.</param>
/// <param name="HasServerCss">Whether the dashboard holds custom CSS, so that the server default is not plain Jellyfin.</param>
/// <param name="SelectedId">The selected theme, the fixed id for plain Jellyfin, or null for the server default.</param>
/// <param name="Themes">The themes the current user can select.</param>
public sealed record ThemeList(bool IsAdmin, bool HasServerCss, Guid? SelectedId, IReadOnlyList<ThemeListItem> Themes);

/// <summary>A theme with everything that can be edited.</summary>
/// <param name="Id">The theme id.</param>
/// <param name="Name">The display name.</param>
/// <param name="Url">The stylesheet link.</param>
/// <param name="Css">The CSS text.</param>
/// <param name="Image">A link to a preview image.</param>
/// <param name="IsShared">Whether every user can select the theme.</param>
/// <param name="Options">The extras users can switch.</param>
public sealed record ThemeContent(Guid Id, string Name, string? Url, string? Css, string? Image, bool IsShared, IReadOnlyList<Data.ThemeOption> Options);

/// <summary>What the web client loads for a theme, in this order.</summary>
/// <param name="Id">The theme id.</param>
/// <param name="Url">The stylesheet link.</param>
/// <param name="Css">The CSS text.</param>
/// <param name="Extras">The CSS of each option that is on.</param>
public sealed record AppliedTheme(Guid Id, string? Url, string? Css, IReadOnlyList<string> Extras);

/// <summary>The selected theme.</summary>
/// <param name="Theme">The theme, or null for the server default.</param>
public sealed record ActiveTheme(AppliedTheme? Theme);

/// <summary>A theme selection.</summary>
/// <param name="ThemeId">The theme id, the fixed id for plain Jellyfin, or null for the server default.</param>
public sealed record SelectionInput(Guid? ThemeId);

/// <summary>A switched theme option.</summary>
/// <param name="ThemeId">The theme id.</param>
/// <param name="OptionId">The option id.</param>
/// <param name="IsEnabled">Whether the option is on.</param>
public sealed record OptionChoiceInput(Guid ThemeId, Guid OptionId, bool IsEnabled);

/// <summary>The CSS that is loaded in addition to every theme.</summary>
/// <param name="Css">The CSS text.</param>
/// <param name="Version">An id that changes with the CSS, or null if there is none. Ignored as input.</param>
public sealed record CommonCss(string? Css, string? Version);
