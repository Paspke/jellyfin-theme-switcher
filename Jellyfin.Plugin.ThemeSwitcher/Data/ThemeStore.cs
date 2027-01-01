using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.ThemeSwitcher.Data;

/// <summary>
/// Keeps all themes and each user's selection in one JSON file.
/// </summary>
public sealed class ThemeStore
{
    private static readonly JsonSerializerOptions _jsonOptions = new() { WriteIndented = true };

    private readonly Lock _lock = new();
    private readonly string _path;
    private readonly ILogger<ThemeStore> _logger;
    private readonly State _state;

    /// <summary>
    /// Initializes a new instance of the <see cref="ThemeStore"/> class.
    /// </summary>
    /// <param name="applicationPaths">The application paths.</param>
    /// <param name="logger">The logger.</param>
    public ThemeStore(IApplicationPaths applicationPaths, ILogger<ThemeStore> logger)
    {
        // Not the plugin's own folder: that one is replaced on every plugin update.
        _path = Path.Combine(applicationPaths.PluginConfigurationsPath, "Jellyfin.Plugin.ThemeSwitcher.json");
        _logger = logger;
        _state = Load();
        CommonVersion = GetVersion(_state.CommonCss);
    }

    /// <summary>
    /// Gets the CSS that is loaded in addition to every theme.
    /// </summary>
    public string CommonCss
    {
        get
        {
            lock (_lock)
            {
                return _state.CommonCss;
            }
        }
    }

    /// <summary>
    /// Gets an id that changes with <see cref="CommonCss"/>, or null if there is none.
    /// </summary>
    public string? CommonVersion { get; private set; }

    /// <summary>
    /// Gets the themes a user may select.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>The themes, sorted by name.</returns>
    public IReadOnlyList<Theme> GetVisible(Guid userId)
    {
        lock (_lock)
        {
            return [.. _state.Themes.Where(t => t.IsVisibleTo(userId)).OrderBy(t => t.Name, StringComparer.CurrentCultureIgnoreCase)];
        }
    }

    /// <summary>
    /// Gets a theme if the user may see it.
    /// </summary>
    /// <param name="id">The theme id.</param>
    /// <param name="userId">The user id.</param>
    /// <returns>The theme or null.</returns>
    public Theme? Get(Guid id, Guid userId)
    {
        lock (_lock)
        {
            return _state.Themes.Find(t => t.Id == id && t.IsVisibleTo(userId));
        }
    }

    /// <summary>
    /// Gets the theme a user has selected.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>The theme, or null if nothing is selected or the theme is no longer available to the user.</returns>
    public Theme? GetSelected(Guid userId)
    {
        lock (_lock)
        {
            if (!_state.Selections.TryGetValue(userId, out var id))
            {
                return null;
            }

            return id == Theme.Plain.Id ? Theme.Plain : Get(id, userId);
        }
    }

    /// <summary>
    /// Counts a user's private themes.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>The number of private themes.</returns>
    public int CountPrivate(Guid userId)
    {
        lock (_lock)
        {
            return _state.Themes.Count(t => !t.IsShared && t.OwnerId == userId);
        }
    }

    /// <summary>
    /// Adds a theme, or replaces the one with the same id.
    /// </summary>
    /// <param name="theme">The theme.</param>
    public void Save(Theme theme)
    {
        lock (_lock)
        {
            var index = _state.Themes.FindIndex(t => t.Id == theme.Id);
            if (index < 0)
            {
                _state.Themes.Add(theme);
            }
            else
            {
                _state.Themes[index] = theme;
            }

            Write();
        }
    }

    /// <summary>
    /// Deletes a theme and every selection of it.
    /// </summary>
    /// <param name="id">The theme id.</param>
    public void Delete(Guid id)
    {
        lock (_lock)
        {
            _state.Themes.RemoveAll(t => t.Id == id);
            foreach (var userId in _state.Selections.Where(s => s.Value == id).Select(s => s.Key).ToList())
            {
                _state.Selections.Remove(userId);
            }

            Write();
        }
    }

    /// <summary>
    /// Sets a user's selected theme.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="themeId">The theme id, or null for the server default.</param>
    public void Select(Guid userId, Guid? themeId)
    {
        lock (_lock)
        {
            if (themeId is { } id)
            {
                _state.Selections[userId] = id;
            }
            else
            {
                _state.Selections.Remove(userId);
            }

            Write();
        }
    }

    /// <summary>
    /// Checks whether a theme option is on for a user.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="option">The option.</param>
    /// <returns>The user's choice, or the option's default.</returns>
    public bool IsEnabled(Guid userId, ThemeOption option)
    {
        lock (_lock)
        {
            return _state.OptionChoices.TryGetValue(userId, out var choices) && choices.TryGetValue(option.Id, out var enabled)
                ? enabled
                : option.IsDefault;
        }
    }

    /// <summary>
    /// Switches a theme option on or off for a user.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="optionId">The option id.</param>
    /// <param name="enabled">The choice.</param>
    public void SetEnabled(Guid userId, Guid optionId, bool enabled)
    {
        lock (_lock)
        {
            if (!_state.OptionChoices.TryGetValue(userId, out var choices))
            {
                _state.OptionChoices[userId] = choices = [];
            }

            choices[optionId] = enabled;
            Write();
        }
    }

    /// <summary>
    /// Sets the CSS that is loaded in addition to every theme.
    /// </summary>
    /// <param name="css">The CSS text.</param>
    public void SetCommonCss(string css)
    {
        lock (_lock)
        {
            _state.CommonCss = css;
            CommonVersion = GetVersion(css);
            Write();
        }
    }

    /// <summary>
    /// Removes a deleted user's private themes and selection. Shared themes stay.
    /// </summary>
    /// <param name="userId">The user id.</param>
    public void RemoveUser(Guid userId)
    {
        lock (_lock)
        {
            var removed = _state.Themes.RemoveAll(t => !t.IsShared && t.OwnerId == userId);
            if (_state.Selections.Remove(userId) | _state.OptionChoices.Remove(userId) | removed > 0)
            {
                Write();
            }
        }
    }

    private static string? GetVersion(string css)
        => css.Length == 0 ? null : Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(css)))[..12];

    private State Load()
    {
        if (!File.Exists(_path))
        {
            return new State();
        }

        try
        {
            using var stream = File.OpenRead(_path);
            return JsonSerializer.Deserialize<State>(stream, _jsonOptions) ?? new State();
        }
        catch (JsonException ex)
        {
            // Keep the unreadable file so that the next save does not destroy it.
            var backup = $"{_path}.broken-{DateTime.UtcNow:yyyyMMddHHmmss}";
            File.Move(_path, backup);
            _logger.LogError(ex, "Could not read the theme file. It was moved to {Backup} and the list starts empty", backup);
            return new State();
        }
    }

    private void Write()
    {
        // Choices for options that no longer exist.
        var optionIds = _state.Themes.SelectMany(t => t.Options).Select(o => o.Id).ToHashSet();
        foreach (var choices in _state.OptionChoices.Values)
        {
            foreach (var id in choices.Keys.Where(id => !optionIds.Contains(id)).ToList())
            {
                choices.Remove(id);
            }
        }

        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        var temp = _path + ".tmp";
        File.WriteAllBytes(temp, JsonSerializer.SerializeToUtf8Bytes(_state, _jsonOptions));
        File.Move(temp, _path, true);
    }

    private sealed class State
    {
        public List<Theme> Themes { get; init; } = [];

        public Dictionary<Guid, Guid> Selections { get; init; } = [];

        public Dictionary<Guid, Dictionary<Guid, bool>> OptionChoices { get; init; } = [];

        public string CommonCss { get; set; } = string.Empty;
    }
}
