using System.Diagnostics.CodeAnalysis;
using Jellyfin.Plugin.ThemeSwitcher.Data;
using Jellyfin.Plugin.ThemeSwitcher.Web;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Model.Branding;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.ThemeSwitcher.Api;

/// <summary>
/// The plugin's API. Every call acts for the signed-in user.
/// </summary>
/// <param name="store">The theme store.</param>
/// <param name="configuration">The server configuration.</param>
[ApiController]
[Authorize]
[Route("ThemeSwitcher")]
[Produces("application/json")]
public class ThemeSwitcherController(ThemeStore store, IServerConfigurationManager configuration) : ControllerBase
{
    private const int MaxNameLength = 100;
    private const int MaxUrlLength = 2000;
    private const int MaxCssLength = 1024 * 1024;
    private const int MaxPrivateThemes = 50;
    private const int MaxOptions = 20;

    private bool IsAdmin => User.IsInRole("Administrator");

    /// <summary>Gets the script that runs in the web client.</summary>
    /// <returns>The script.</returns>
    [HttpGet("client.js")]
    [AllowAnonymous]
    [Produces("text/javascript")]
    public ActionResult GetClientScript()
    {
        // The injected tag carries the build id, so a new plugin version gets a new address.
        Response.Headers.CacheControl = Request.Query["v"] == ClientScript.Version ? "public, max-age=31536000, immutable" : "no-cache";
        return File(ClientScript.Content, "text/javascript; charset=utf-8");
    }

    /// <summary>Gets the themes the user can select.</summary>
    /// <returns>The list.</returns>
    [HttpGet("Themes")]
    public ActionResult<ThemeList> GetThemes()
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        var themes = store.GetVisible(userId)
            .Select(t => new ThemeListItem(
                t.Id,
                t.Name,
                t.IsShared,
                t.IsEditableBy(userId, IsAdmin),
                t.Image,
                ThemeUrl.FindSource(t),
                [.. t.Options.Select(o => new OptionListItem(o.Id, o.Name, store.IsEnabled(userId, o)))]))
            .ToList();
        var hasServerCss = !string.IsNullOrWhiteSpace(configuration.GetConfiguration<BrandingOptions>("branding").CustomCss);
        return new ThemeList(IsAdmin, hasServerCss, store.GetSelected(userId)?.Id, themes);
    }

    /// <summary>Gets one theme with its content.</summary>
    /// <param name="id">The theme id.</param>
    /// <returns>The theme.</returns>
    [HttpGet("Themes/{id:guid}")]
    public ActionResult<ThemeContent> GetTheme(Guid id)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        return store.Get(id, userId) is { } theme ? ToContent(theme) : NotFound();
    }

    /// <summary>Creates a theme.</summary>
    /// <param name="input">The theme.</param>
    /// <returns>The created theme.</returns>
    [HttpPost("Themes")]
    public ActionResult<ThemeContent> CreateTheme([FromBody] ThemeInput input)
    {
        if (!TryGetUser(out var userId) || (input.IsShared && !IsAdmin))
        {
            return Forbid();
        }

        if (!input.IsShared && store.CountPrivate(userId) >= MaxPrivateThemes)
        {
            return Fail("TooMany");
        }

        return Store(new Theme(Guid.NewGuid(), string.Empty, null, null, userId, false), input);
    }

    /// <summary>Changes a theme.</summary>
    /// <param name="id">The theme id.</param>
    /// <param name="input">The new values.</param>
    /// <returns>The changed theme.</returns>
    [HttpPost("Themes/{id:guid}")]
    public ActionResult<ThemeContent> UpdateTheme(Guid id, [FromBody] ThemeInput input)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        if (store.Get(id, userId) is not { } theme)
        {
            return NotFound();
        }

        if (!theme.IsEditableBy(userId, IsAdmin) || (input.IsShared && !IsAdmin))
        {
            return Forbid();
        }

        return Store(theme, input);
    }

    /// <summary>Deletes a theme.</summary>
    /// <param name="id">The theme id.</param>
    /// <returns>No content.</returns>
    [HttpDelete("Themes/{id:guid}")]
    public ActionResult DeleteTheme(Guid id)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        if (store.Get(id, userId) is not { } theme)
        {
            return NotFound();
        }

        if (!theme.IsEditableBy(userId, IsAdmin))
        {
            return Forbid();
        }

        store.Delete(id);
        return NoContent();
    }

    /// <summary>Checks a theme that is not saved yet and returns it the way it would be applied.</summary>
    /// <param name="input">The theme.</param>
    /// <returns>The theme.</returns>
    [HttpPost("Preview")]
    public ActionResult<AppliedTheme> Preview([FromBody] ThemeInput input)
    {
        var theme = new Theme(Guid.Empty, string.Empty, null, null, Guid.Empty, false);
        return SetContent(ref theme, input) is { } error ? Fail(error) : ToApplied(theme, o => o.IsDefault);
    }

    /// <summary>Gets the user's selected theme.</summary>
    /// <returns>The theme.</returns>
    [HttpGet("Active")]
    public ActionResult<ActiveTheme> GetActive()
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        return new ActiveTheme(store.GetSelected(userId) is { } theme ? ToApplied(theme, o => store.IsEnabled(userId, o)) : null);
    }

    /// <summary>Selects a theme for the user.</summary>
    /// <param name="input">The selection.</param>
    /// <returns>The theme that is now active.</returns>
    [HttpPost("Active")]
    public ActionResult<ActiveTheme> SetActive([FromBody] SelectionInput input)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        if (input.ThemeId is { } id && id != Theme.Plain.Id && store.Get(id, userId) is null)
        {
            return NotFound();
        }

        store.Select(userId, input.ThemeId);
        return GetActive();
    }

    /// <summary>Switches a theme option on or off for the user.</summary>
    /// <param name="input">The choice.</param>
    /// <returns>The theme that is active, with its options.</returns>
    [HttpPost("Options")]
    public ActionResult<ActiveTheme> SetOption([FromBody] OptionChoiceInput input)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        if (store.Get(input.ThemeId, userId)?.Options.Any(o => o.Id == input.OptionId) != true)
        {
            return NotFound();
        }

        store.SetEnabled(userId, input.OptionId, input.IsEnabled);
        return GetActive();
    }

    /// <summary>Gets the CSS for all themes as a stylesheet. Like Jellyfin's own branding CSS it is public, the login page needs it.</summary>
    /// <returns>The stylesheet.</returns>
    [HttpGet("common.css")]
    [AllowAnonymous]
    [Produces("text/css")]
    public ActionResult GetCommonStylesheet()
    {
        Response.Headers.CacheControl = Request.Query["v"] == store.CommonVersion ? "public, max-age=31536000, immutable" : "no-cache";
        return Content(store.CommonCss, "text/css; charset=utf-8");
    }

    /// <summary>Gets the CSS for all themes for editing.</summary>
    /// <returns>The CSS.</returns>
    [HttpGet("Common")]
    public ActionResult<CommonCss> GetCommon()
        => IsAdmin ? new CommonCss(store.CommonCss, store.CommonVersion) : Forbid();

    /// <summary>Sets the CSS for all themes.</summary>
    /// <param name="input">The CSS.</param>
    /// <returns>The saved CSS.</returns>
    [HttpPost("Common")]
    public ActionResult<CommonCss> SetCommon([FromBody] CommonCss input)
    {
        if (!IsAdmin)
        {
            return Forbid();
        }

        if (input.Css?.Length > MaxCssLength)
        {
            return Fail("TooLarge");
        }

        store.SetCommonCss(input.Css?.Trim() ?? string.Empty);
        return GetCommon();
    }

    private static ThemeContent ToContent(Theme theme)
        => new(theme.Id, theme.Name, theme.Url, theme.Css, theme.Image, theme.IsShared, theme.Options);

    private static AppliedTheme ToApplied(Theme theme, Func<ThemeOption, bool> isEnabled)
        => new(theme.Id, theme.Url, theme.Css, [.. theme.Options.Where(isEnabled).Select(o => o.Css)]);

    /// <summary>Converts the input's options. Returns false if one of them is incomplete.</summary>
    private static bool TryGetOptions(Theme theme, ThemeInput input, out List<ThemeOption> options)
    {
        options = [];
        foreach (var option in input.Options ?? [])
        {
            var name = option.Name?.Trim();
            var css = option.Css?.Trim() ?? string.Empty;
            if (ThemeUrl.TryNormalize(css, out var url))
            {
                css = $"@import url(\"{url}\");";
            }

            var isCss = css.Contains('{', StringComparison.Ordinal) || css.Contains("@import", StringComparison.OrdinalIgnoreCase);
            if (string.IsNullOrEmpty(name) || name.Length > MaxNameLength || !isCss)
            {
                return false;
            }

            // Keeping the id keeps the users' choices. An id from elsewhere must not be taken over.
            var id = theme.Options.Any(o => o.Id == option.Id) ? option.Id!.Value : Guid.NewGuid();
            options.Add(new ThemeOption(id, name, css, option.IsDefault));
        }

        return true;
    }

    /// <summary>Applies everything but the name and the sharing to a theme. Returns an error code, or null if all is fine.</summary>
    private static string? SetContent(ref Theme theme, ThemeInput input)
    {
        var css = string.IsNullOrWhiteSpace(input.Css) ? null : input.Css;
        string? url = null;

        if (!string.IsNullOrWhiteSpace(input.Url) && (!ThemeUrl.TryNormalize(input.Url, out url) || url.Length > MaxUrlLength))
        {
            if (!input.Url.Contains("@import", StringComparison.OrdinalIgnoreCase))
            {
                return "Url";
            }

            // Several @import lines, or one with conditions: that is CSS, and it has to come first.
            url = null;
            css = $"{input.Url.Trim()}\n{css}".TrimEnd();
        }

        string? image = null;
        if (!string.IsNullOrWhiteSpace(input.Image) && (!ThemeUrl.TryNormalize(input.Image, out image) || image.Length > MaxUrlLength))
        {
            return "Image";
        }

        if (input.Options?.Count > MaxOptions || !TryGetOptions(theme, input, out var options))
        {
            return "Option";
        }

        if ((css?.Length ?? 0) + options.Sum(o => o.Css.Length) > MaxCssLength)
        {
            return "TooLarge";
        }

        if (url is null && css is null)
        {
            return "Empty";
        }

        theme = theme with { Url = url, Css = css, Image = image, Options = options };
        return null;
    }

    private ActionResult<ThemeContent> Store(Theme theme, ThemeInput input)
    {
        var name = input.Name?.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > MaxNameLength)
        {
            return Fail("Name");
        }

        if (SetContent(ref theme, input) is { } error)
        {
            return Fail(error);
        }

        theme = theme with { Name = name, IsShared = input.IsShared };
        store.Save(theme);
        return ToContent(theme);
    }

    /// <summary>The client translates the code into a message.</summary>
    private BadRequestObjectResult Fail(string code) => BadRequest(new { Code = code });

    /// <summary>API keys are authenticated but belong to no user.</summary>
    private bool TryGetUser([NotNullWhen(true)] out Guid userId)
        => Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out userId) && userId != Guid.Empty;
}
