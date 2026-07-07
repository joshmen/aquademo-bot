namespace HandySuites.Chatbot.Api.Integrations.Meta;

public enum MetaInboundChannel
{
    Facebook,
    Instagram
}

public sealed record MetaInboundMessage(
    MetaInboundChannel Channel,
    string RecipientId,
    string SenderId,
    string MessageId,
    string Text,
    DateTimeOffset Timestamp,
    string RawPayload);

public sealed record MetaPersistedMessage(
    int ConversationId,
    Guid PublicId,
    string ReplyText,
    bool ReplySent,
    bool DryRun);
