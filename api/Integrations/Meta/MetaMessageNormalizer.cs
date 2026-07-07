using System.Text.Json;

namespace HandySuites.Chatbot.Api.Integrations.Meta;

public sealed class MetaMessageNormalizer
{
    public IReadOnlyList<MetaInboundMessage> Normalize(string rawPayload)
    {
        using var doc = JsonDocument.Parse(rawPayload);
        var root = doc.RootElement;
        if (!root.TryGetProperty("object", out var objectEl)) return Array.Empty<MetaInboundMessage>();

        var channel = objectEl.GetString() switch
        {
            "instagram" => MetaInboundChannel.Instagram,
            "page" => MetaInboundChannel.Facebook,
            _ => (MetaInboundChannel?)null
        };
        if (channel is null) return Array.Empty<MetaInboundMessage>();
        if (!root.TryGetProperty("entry", out var entries) || entries.ValueKind != JsonValueKind.Array)
            return Array.Empty<MetaInboundMessage>();

        var messages = new List<MetaInboundMessage>();
        foreach (var entry in entries.EnumerateArray())
        {
            if (!entry.TryGetProperty("messaging", out var messaging) || messaging.ValueKind != JsonValueKind.Array)
                continue;

            foreach (var ev in messaging.EnumerateArray())
            {
                if (!ev.TryGetProperty("message", out var msg)) continue;
                if (msg.TryGetProperty("is_echo", out var echo) && echo.ValueKind == JsonValueKind.True) continue;
                if (!msg.TryGetProperty("text", out var textEl)) continue;

                var text = textEl.GetString()?.Trim();
                if (string.IsNullOrWhiteSpace(text)) continue;

                var senderId = ev.TryGetProperty("sender", out var sender) && sender.TryGetProperty("id", out var sid)
                    ? sid.GetString() ?? ""
                    : "";
                var recipientId = ev.TryGetProperty("recipient", out var recipient) && recipient.TryGetProperty("id", out var rid)
                    ? rid.GetString() ?? ""
                    : entry.TryGetProperty("id", out var eid) ? eid.GetString() ?? "" : "";
                var messageId = msg.TryGetProperty("mid", out var mid)
                    ? mid.GetString() ?? Guid.NewGuid().ToString("N")
                    : Guid.NewGuid().ToString("N");
                var timestampMs = ev.TryGetProperty("timestamp", out var ts) && ts.TryGetInt64(out var ms)
                    ? ms
                    : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

                if (string.IsNullOrWhiteSpace(senderId)) continue;
                messages.Add(new MetaInboundMessage(
                    channel.Value,
                    recipientId,
                    senderId,
                    messageId,
                    text,
                    DateTimeOffset.FromUnixTimeMilliseconds(timestampMs),
                    rawPayload));
            }
        }

        return messages;
    }
}
