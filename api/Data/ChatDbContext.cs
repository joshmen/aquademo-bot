using HandySuites.Chatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HandySuites.Chatbot.Api.Data;

/// <summary>
/// DbContext autonomo del chatbot (DB handy_chat, pgvector). NO referencia el ERP.
/// snake_case via EFCore.NamingConventions (configurado en Program.cs).
/// </summary>
public class ChatDbContext : DbContext
{
    public ChatDbContext(DbContextOptions<ChatDbContext> options) : base(options) { }

    public DbSet<KbDocument> KbDocuments => Set<KbDocument>();
    public DbSet<KbEmbedding> KbEmbeddings => Set<KbEmbedding>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<ChatMessage> Messages => Set<ChatMessage>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Quote> Quotes => Set<Quote>();
    public DbSet<Visit> Visits => Set<Visit>();
    public DbSet<Equipment> Equipment => Set<Equipment>();
    public DbSet<BotSettings> BotSettings => Set<BotSettings>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.HasPostgresExtension("vector");

        b.Entity<KbDocument>(e =>
        {
            e.Property(d => d.Slug).HasMaxLength(160);
            e.HasIndex(d => d.Slug).IsUnique();
            e.HasMany(d => d.Embeddings).WithOne(x => x.Document!)
                .HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<KbEmbedding>(e =>
        {
            e.HasIndex(x => new { x.DocumentId, x.ChunkIndex }).IsUnique();
            // Indice HNSW para busqueda por similitud coseno (RAG).
            e.HasIndex(x => x.Embedding).HasMethod("hnsw").HasOperators("vector_cosine_ops");
        });

        b.Entity<Conversation>(e =>
        {
            e.HasIndex(x => x.PublicId).IsUnique();
            e.HasIndex(x => new { x.Status, x.ActualizadoEn });
            // Barrido de auto-reanudacion del bot (BackgroundService): human vencido.
            e.HasIndex(x => new { x.Mode, x.ModeExpiresAt });
            e.HasMany(x => x.Messages).WithOne(m => m.Conversation!)
                .HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<ChatMessage>(e => e.HasIndex(x => new { x.ConversationId, x.CreadoEn }));

        b.Entity<Lead>(e =>
        {
            // Un lead por conversacion (PG permite multiples NULL en indice unico).
            e.HasIndex(x => x.ConversationId).IsUnique();
            e.HasOne(x => x.Conversation).WithMany()
                .HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.SetNull);
        });

        // ── CRM del backoffice (cotizaciones, agenda, mantenimiento) ──
        // La conversacion es opcional: borrarla no borra el registro comercial.
        b.Entity<Quote>(e =>
        {
            e.Property(x => x.Folio).HasMaxLength(24);
            e.HasIndex(x => x.Folio).IsUnique();
            e.HasIndex(x => x.CreadoEn);
            e.HasOne(x => x.Conversation).WithMany()
                .HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<Visit>(e =>
        {
            e.HasIndex(x => x.Day);
            e.HasOne(x => x.Conversation).WithMany()
                .HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<Equipment>(e =>
        {
            e.HasIndex(x => x.NextServiceOn);
            e.HasOne(x => x.Conversation).WithMany()
                .HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.SetNull);
        });

        // Fila unica (Id == 1): el demo tiene un solo tenant.
        b.Entity<BotSettings>(e => e.Property(x => x.Id).ValueGeneratedNever());

        base.OnModelCreating(b);
    }
}
