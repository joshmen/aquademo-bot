using System.Text;
using HandySuites.Chatbot.Api.Data;
using HandySuites.Chatbot.Api.Hubs;
using HandySuites.Chatbot.Api.Models;
using HandySuites.Chatbot.Api.Services;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HandySuites.Chatbot.Api.Integrations.Meta;

public sealed class MetaInboundService
{
    private const int MaxInboundLength = 2000;

    private readonly ChatDbContext _db;
    private readonly ChatService _chat;
    private readonly MetaGraphClient _graph;
    private readonly IHubContext<InboxHub> _hub;
    private readonly MetaOptions _options;
    private readonly ILogger<MetaInboundService> _log;

    public MetaInboundService(
        ChatDbContext db,
        ChatService chat,
        MetaGraphClient graph,
        IHubContext<InboxHub> hub,
        IOptions<MetaOptions> options,
        ILogger<MetaInboundService> log)
    {
        _db = db;
        _chat = chat;
        _graph = graph;
        _hub = hub;
        _options = options.Value;
        _log = log;
    }

    public async Task<MetaPersistedMessage> HandleAsync(MetaInboundMessage inbound, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var visitorId = ExternalVisitorId(inbound);
        var channel = inbound.Channel == MetaInboundChannel.Instagram ? ChatChannel.Instagram : ChatChannel.Facebook;
        var text = inbound.Text.Length > MaxInboundLength ? inbound.Text[..MaxInboundLength] : inbound.Text;

        var conv = await _db.Conversations
            .FirstOrDefaultAsync(c => c.Channel == channel && c.VisitorId == visitorId && c.Status != ConversationStatus.Closed, ct);

        if (conv is null)
        {
            conv = new Conversation
            {
                VisitorId = visitorId,
                Channel = channel,
                OriginPage = $"meta:{inbound.Channel.ToString().ToLowerInvariant()}:{inbound.RecipientId}",
                Device = "Meta Messaging",
                Status = ConversationStatus.Bot,
                Mode = ConversationMode.Bot,
                CreadoEn = now,
                ActualizadoEn = now
            };
            _db.Conversations.Add(conv);
            await _db.SaveChangesAsync(ct);
        }

        var reply = await BuildBotReplyAsync(conv, text, ct);
        var sent = await _graph.SendTextAsync(inbound.SenderId, reply, ct);

        await _hub.Clients.Group("agents").SendAsync("InboxActivity", new
        {
            conversationId = conv.Id,
            channel = inbound.Channel.ToString().ToLowerInvariant(),
            at = now
        }, ct);

        return new MetaPersistedMessage(conv.Id, conv.PublicId, reply, sent, _options.DryRun);
    }

    private async Task<string> BuildBotReplyAsync(Conversation conv, string text, CancellationToken ct)
    {
        try
        {
            var sb = new StringBuilder();
            await foreach (var frame in _chat.StreamTurnAsync(conv, text, ct))
            {
                var delta = TryExtractDelta(frame);
                if (!string.IsNullOrEmpty(delta)) sb.Append(delta);
            }

            var answer = sb.ToString().Trim();
            if (!string.IsNullOrWhiteSpace(answer)) return answer;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _log.LogWarning(ex, "Meta inbound bot reply failed for conversation {ConversationId}", conv.Id);
        }

        const string fallback = "Gracias, recibimos tu mensaje. Un asesor te contactara en breve.";
        _db.Messages.Add(new ChatMessage
        {
            ConversationId = conv.Id,
            Role = MessageRole.System,
            Content = "Meta fallback: no se pudo generar respuesta automatica.",
            CreadoEn = DateTime.UtcNow
        });
        conv.Status = ConversationStatus.Waiting;
        conv.ActualizadoEn = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return fallback;
    }

    private static string? TryExtractDelta(string jsonFrame)
    {
        try
        {
            using var doc = System.Text.Json.JsonDocument.Parse(jsonFrame);
            return doc.RootElement.TryGetProperty("delta", out var delta) ? delta.GetString() : null;
        }
        catch
        {
            return null;
        }
    }

    private static string ExternalVisitorId(MetaInboundMessage inbound)
        => $"meta:{inbound.Channel.ToString().ToLowerInvariant()}:{inbound.SenderId}";
}
