using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace HandySuites.Chatbot.Api.Integrations.Meta;

public sealed class MetaGraphClient
{
    private readonly HttpClient _http;
    private readonly MetaOptions _options;
    private readonly ILogger<MetaGraphClient> _log;

    public MetaGraphClient(HttpClient http, IOptions<MetaOptions> options, ILogger<MetaGraphClient> log)
    {
        _http = http;
        _options = options.Value;
        _log = log;
    }

    public async Task<bool> SendTextAsync(string recipientId, string text, CancellationToken ct = default)
    {
        if (_options.DryRun)
        {
            _log.LogInformation("Meta dry-run reply to {RecipientId}: {Text}", recipientId, text);
            return false;
        }

        if (string.IsNullOrWhiteSpace(_options.PageAccessToken))
        {
            _log.LogWarning("Meta reply skipped: PageAccessToken missing");
            return false;
        }

        var version = string.IsNullOrWhiteSpace(_options.GraphApiVersion) ? "v23.0" : _options.GraphApiVersion.Trim('/');
        var request = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{version}/me/messages");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.PageAccessToken);
        request.Content = new StringContent(JsonSerializer.Serialize(new
        {
            recipient = new { id = recipientId },
            messaging_type = "RESPONSE",
            message = new { text }
        }), Encoding.UTF8, "application/json");

        using var response = await _http.SendAsync(request, ct);
        if (response.IsSuccessStatusCode) return true;

        var body = await response.Content.ReadAsStringAsync(ct);
        _log.LogWarning("Meta Graph reply failed status={Status} body={Body}", (int)response.StatusCode, body);
        return false;
    }
}
