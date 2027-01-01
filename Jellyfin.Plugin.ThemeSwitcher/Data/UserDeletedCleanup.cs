using Jellyfin.Data.Events.Users;
using MediaBrowser.Controller.Events;

namespace Jellyfin.Plugin.ThemeSwitcher.Data;

/// <summary>
/// Removes a user's private themes when the user is deleted.
/// </summary>
/// <param name="store">The theme store.</param>
public class UserDeletedCleanup(ThemeStore store) : IEventConsumer<UserDeletedEventArgs>
{
    /// <inheritdoc />
    public Task OnEvent(UserDeletedEventArgs eventArgs)
    {
        store.RemoveUser(eventArgs.Argument.Id);
        return Task.CompletedTask;
    }
}
