using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.ThemeSwitcher;

/// <summary>
/// The Theme Switcher plugin. Themes live in <see cref="Data.ThemeStore"/>, not in the plugin configuration.
/// </summary>
public class Plugin : BasePlugin<BasePluginConfiguration>, IHasWebPages
{
    /// <summary>
    /// Initializes a new instance of the <see cref="Plugin"/> class.
    /// </summary>
    /// <param name="applicationPaths">The application paths.</param>
    /// <param name="xmlSerializer">The XML serializer.</param>
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
    }

    /// <inheritdoc />
    public override string Name => "Theme Switcher";

    /// <inheritdoc />
    public override string Description => "Save CSS themes, switch between them in the user settings and share them with all users.";

    /// <inheritdoc />
    public override Guid Id => Guid.Parse("68faa00b-bdd3-4e99-8b6a-c3ca9c3f3a7d");

    /// <inheritdoc />
    public IEnumerable<PluginPageInfo> GetPages() =>
    [
        new PluginPageInfo
        {
            Name = "ThemeSwitcher",
            DisplayName = "Themes",
            EmbeddedResourcePath = "admin.html",
            EnableInMainMenu = true,
            MenuIcon = "palette"
        }
    ];
}
