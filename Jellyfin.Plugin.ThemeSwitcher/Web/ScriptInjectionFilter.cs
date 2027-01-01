using System.Text;
using Jellyfin.Plugin.ThemeSwitcher.Data;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Net.Http.Headers;

namespace Jellyfin.Plugin.ThemeSwitcher.Web;

/// <summary>
/// Adds the plugin's script tag to the web client's index page while it is being sent. No file is changed on disk.
/// </summary>
/// <param name="store">The theme store.</param>
/// <param name="logger">The logger.</param>
public class ScriptInjectionFilter(ThemeStore store, ILogger<ScriptInjectionFilter> logger) : IStartupFilter
{
    // Relative to /web/, so it also works with a base URL or behind a reverse proxy path.
    // At the end of the body it runs before the web client's deferred scripts, so the last theme is there from the first paint.
    private static readonly string _tag = $"<script src=\"../ThemeSwitcher/client.js?v={ClientScript.Version}\"></script>";

    /// <inheritdoc />
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(InvokeAsync);
        next(app);
    };

    /// <summary>The CSS for all themes. As part of the page it is there from the first paint, on the login page too.</summary>
    private string GetCommonTag() => store.CommonVersion is { } version
        ? $"<link id=\"themeSwitcherCommon\" rel=\"stylesheet\" href=\"../ThemeSwitcher/common.css?v={version}\">"
        : string.Empty;

    private static bool IsIndexPage(HttpRequest request)
    {
        var path = request.Path.Value ?? string.Empty;
        return HttpMethods.IsGet(request.Method)
            && (path.EndsWith("/web/", StringComparison.OrdinalIgnoreCase)
                || path.EndsWith("/web/index.html", StringComparison.OrdinalIgnoreCase));
    }

    private async Task InvokeAsync(HttpContext context, RequestDelegate next)
    {
        if (!IsIndexPage(context.Request))
        {
            await next(context).ConfigureAwait(false);
            return;
        }

        // The page has to arrive complete and uncompressed.
        foreach (var header in new[] { HeaderNames.AcceptEncoding, HeaderNames.IfNoneMatch, HeaderNames.IfModifiedSince, HeaderNames.Range })
        {
            context.Request.Headers.Remove(header);
        }

        var response = context.Response;
        var originalBody = response.Body;
        using var buffer = new MemoryStream();
        response.Body = buffer;
        try
        {
            await next(context).ConfigureAwait(false);
        }
        finally
        {
            response.Body = originalBody;
        }

        var content = buffer.ToArray();
        if (response.StatusCode == StatusCodes.Status200OK
            && response.ContentType?.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) == true)
        {
            var html = Encoding.UTF8.GetString(content);
            var position = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
            if (position < 0)
            {
                logger.LogWarning("The web client's index page has no closing body tag, so themes cannot be loaded");
            }
            else
            {
                content = Encoding.UTF8.GetBytes(html.Insert(position, GetCommonTag() + _tag));
                response.Headers.Remove(HeaderNames.ETag);
                response.Headers.Remove(HeaderNames.LastModified);
                response.Headers.Remove(HeaderNames.AcceptRanges);
                response.ContentLength = content.Length;
            }
        }

        if (content.Length > 0)
        {
            await originalBody.WriteAsync(content, context.RequestAborted).ConfigureAwait(false);
        }
    }
}
