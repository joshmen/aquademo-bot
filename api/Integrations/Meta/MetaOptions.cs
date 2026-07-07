namespace HandySuites.Chatbot.Api.Integrations.Meta;

public sealed class MetaOptions
{
    public bool Enabled { get; set; }
    public bool DryRun { get; set; } = true;
    public bool AllowUnsignedInDevelopment { get; set; } = true;
    public string VerifyToken { get; set; } = "";
    public string AppSecret { get; set; } = "";
    public string PageAccessToken { get; set; } = "";
    public string GraphApiVersion { get; set; } = "v23.0";
}
