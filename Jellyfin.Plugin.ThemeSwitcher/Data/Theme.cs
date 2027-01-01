namespace Jellyfin.Plugin.ThemeSwitcher.Data;

/// <summary>
/// A stored theme. At least one of <see cref="Url"/> and <see cref="Css"/> is set; the URL is loaded first.
/// </summary>
/// <param name="Id">The theme id.</param>
/// <param name="Name">The display name.</param>
/// <param name="Url">The stylesheet link, or null.</param>
/// <param name="Css">The CSS text, or null.</param>
/// <param name="OwnerId">The user who created the theme.</param>
/// <param name="IsShared">Whether every user can select the theme.</param>
/// <param name="Image">A link to a preview image, or null to use one from the theme's repository.</param>
/// <param name="Options">The extras users can switch.</param>
public sealed record Theme(
    Guid Id,
    string Name,
    string? Url,
    string? Css,
    Guid OwnerId,
    bool IsShared,
    string? Image = null,
    IReadOnlyList<ThemeOption>? Options = null)
{
    /// <summary>
    /// Gets the extras users can switch. Files from before version 1.2 have none.
    /// </summary>
    public IReadOnlyList<ThemeOption> Options { get; init; } = Options ?? [];

    /// <summary>
    /// Gets the built-in choice that switches all custom CSS off. It is never stored.
    /// The id is fixed and not empty, because Jellyfin sends empty ids as null.
    /// </summary>
    public static Theme Plain { get; } = new(new Guid("00000000-0000-0000-0000-000000000001"), string.Empty, null, null, Guid.Empty, true);

    /// <summary>
    /// Checks whether a user may select the theme.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>True if the theme is shared or the user's own.</returns>
    public bool IsVisibleTo(Guid userId) => IsShared || OwnerId == userId;

    /// <summary>
    /// Checks whether a user may change or delete the theme.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="isAdmin">Whether the user is an administrator.</param>
    /// <returns>True for admins on shared themes, and for owners on private ones.</returns>
    public bool IsEditableBy(Guid userId, bool isAdmin) => IsShared ? isAdmin : OwnerId == userId;
}
