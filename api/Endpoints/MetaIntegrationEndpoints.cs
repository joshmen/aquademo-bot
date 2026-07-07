using HandySuites.Chatbot.Api.Integrations.Meta;
using Microsoft.Extensions.Options;

namespace HandySuites.Chatbot.Api.Endpoints;

public static class MetaIntegrationEndpoints
{
    public static void MapMetaIntegrationEndpoints(this IEndpointRouteBuilder app)
    {
        var meta = app.MapGroup("/integrations/meta");

        meta.MapGet("/webhook", (HttpRequest req, IOptions<MetaOptions> options) =>
        {
            var mode = req.Query["hub.mode"].ToString();
            var token = req.Query["hub.verify_token"].ToString();
            var challenge = req.Query["hub.challenge"].ToString();

            if (mode == "subscribe" && !string.IsNullOrWhiteSpace(challenge) && token == options.Value.VerifyToken)
                return Results.Text(challenge, "text/plain");

            return Results.StatusCode(StatusCodes.Status403Forbidden);
        });

        meta.MapPost("/webhook", async (
            HttpRequest req,
            IWebHostEnvironment env,
            IOptions<MetaOptions> options,
            MetaSignatureValidator validator,
            MetaMessageNormalizer normalizer,
            MetaInboundService inboundService,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            var log = loggerFactory.CreateLogger("MetaWebhook");
            using var reader = new StreamReader(req.Body);
            var payload = await reader.ReadToEndAsync(ct);

            if (!options.Value.Enabled)
            {
                log.LogInformation("Meta webhook received while disabled");
                return Results.Ok(new { status = "disabled" });
            }

            var signature = req.Headers["X-Hub-Signature-256"].ToString();
            var allowUnsigned = env.IsDevelopment() && options.Value.AllowUnsignedInDevelopment;
            if (!allowUnsigned && !validator.IsValid(payload, signature, options.Value.AppSecret))
                return Results.StatusCode(StatusCodes.Status403Forbidden);

            IReadOnlyList<MetaInboundMessage> messages;
            try
            {
                messages = normalizer.Normalize(payload);
            }
            catch (Exception ex)
            {
                log.LogWarning(ex, "Meta webhook payload parse failed");
                return Results.BadRequest(new { error = "invalid_payload" });
            }

            var results = new List<object>();
            foreach (var msg in messages)
            {
                var result = await inboundService.HandleAsync(msg, ct);
                results.Add(new
                {
                    result.ConversationId,
                    result.PublicId,
                    result.DryRun,
                    result.ReplySent
                });
            }

            return Results.Ok(new { status = "ok", messages = results.Count, results });
        });
    }
}
