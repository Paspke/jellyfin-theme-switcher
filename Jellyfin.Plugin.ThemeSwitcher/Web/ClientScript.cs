namespace Jellyfin.Plugin.ThemeSwitcher.Web;

/// <summary>
/// The embedded web client script.
/// </summary>
public static class ClientScript
{
    /// <summary>Gets an id that changes with every build.</summary>
    public static string Version { get; } = typeof(ClientScript).Module.ModuleVersionId.ToString("N")[..12];

    /// <summary>Gets the script's bytes.</summary>
    public static byte[] Content { get; } = Load();

    private static byte[] Load()
    {
        using var stream = typeof(ClientScript).Assembly.GetManifestResourceStream("client.js")!;
        using var memory = new MemoryStream();
        stream.CopyTo(memory);
        return memory.ToArray();
    }
}
