using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace HandySuites.Chatbot.Api.Migrations
{
    /// <summary>
    /// AquaDemo CRM: enriquecimiento del lead + cotizaciones, agenda, mantenimiento
    /// y configuracion del bot.
    ///
    /// ESTRICTAMENTE ADITIVA: solo AddColumn (nullable) y CreateTable. No hay DropColumn,
    /// DropTable ni AlterColumn, asi que aplicarla sobre una base con datos no destruye
    /// nada y no reescribe las filas existentes.
    ///
    /// Escrita a mano (sin `dotnet ef migrations add`). Los atributos [DbContext] y
    /// [Migration] viven en el .Designer.cs, como en las generadas por la herramienta.
    /// </summary>
    public partial class AquaDemoCrm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // ── leads: campos de enriquecimiento (todos nullable = "no capturado") ──
            migrationBuilder.AddColumn<string>(name: "channel", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "device", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "location", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "place_type", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "colony", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "interest_id", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "suggestion", table: "leads", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "status", table: "leads", type: "text", nullable: true);

            // ── cotizaciones ──
            migrationBuilder.CreateTable(
                name: "quotes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    conversation_id = table.Column<int>(type: "integer", nullable: true),
                    folio = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    client_name = table.Column<string>(type: "text", nullable: true),
                    summary = table.Column<string>(type: "text", nullable: false),
                    monto = table.Column<decimal>(type: "numeric", nullable: false),
                    channel = table.Column<string>(type: "text", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    items_json = table.Column<string>(type: "jsonb", nullable: false),
                    creado_en = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_quotes", x => x.id);
                    table.ForeignKey(
                        name: "fk_quotes_conversations_conversation_id",
                        column: x => x.conversation_id,
                        principalTable: "conversations",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            // ── agenda de visitas ──
            migrationBuilder.CreateTable(
                name: "visits",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    conversation_id = table.Column<int>(type: "integer", nullable: true),
                    client_name = table.Column<string>(type: "text", nullable: true),
                    day = table.Column<DateOnly>(type: "date", nullable: false),
                    hour = table.Column<string>(type: "text", nullable: false),
                    zone = table.Column<string>(type: "text", nullable: true),
                    service_id = table.Column<string>(type: "text", nullable: true),
                    service_name = table.Column<string>(type: "text", nullable: true),
                    technician_id = table.Column<string>(type: "text", nullable: true),
                    technician_name = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<string>(type: "text", nullable: false),
                    creado_en = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_visits", x => x.id);
                    table.ForeignKey(
                        name: "fk_visits_conversations_conversation_id",
                        column: x => x.conversation_id,
                        principalTable: "conversations",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            // ── equipos instalados / mantenimiento ──
            migrationBuilder.CreateTable(
                name: "equipment",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    conversation_id = table.Column<int>(type: "integer", nullable: true),
                    client_name = table.Column<string>(type: "text", nullable: true),
                    name = table.Column<string>(type: "text", nullable: false),
                    installed_on = table.Column<DateOnly>(type: "date", nullable: false),
                    last_service_on = table.Column<DateOnly>(type: "date", nullable: true),
                    next_service_on = table.Column<DateOnly>(type: "date", nullable: false),
                    interval_months = table.Column<int>(type: "integer", nullable: false),
                    channel = table.Column<string>(type: "text", nullable: false),
                    reminder_status = table.Column<string>(type: "text", nullable: false),
                    creado_en = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_equipment", x => x.id);
                    table.ForeignKey(
                        name: "fk_equipment_conversations_conversation_id",
                        column: x => x.conversation_id,
                        principalTable: "conversations",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            // ── configuracion del bot (fila unica id = 1) ──
            migrationBuilder.CreateTable(
                name: "bot_settings",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false),
                    bot_name = table.Column<string>(type: "text", nullable: false),
                    greeting = table.Column<string>(type: "text", nullable: false),
                    tone = table.Column<string>(type: "text", nullable: false),
                    after_hours = table.Column<bool>(type: "boolean", nullable: false),
                    ask_phone = table.Column<bool>(type: "boolean", nullable: false),
                    handoff = table.Column<bool>(type: "boolean", nullable: false),
                    calc = table.Column<bool>(type: "boolean", nullable: false),
                    price_rule = table.Column<string>(type: "text", nullable: false),
                    reminders_on = table.Column<bool>(type: "boolean", nullable: false),
                    actualizado_en = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_bot_settings", x => x.id);
                });

            migrationBuilder.CreateIndex(name: "ix_quotes_conversation_id", table: "quotes", column: "conversation_id");
            migrationBuilder.CreateIndex(name: "ix_quotes_creado_en", table: "quotes", column: "creado_en");
            migrationBuilder.CreateIndex(name: "ix_quotes_folio", table: "quotes", column: "folio", unique: true);
            migrationBuilder.CreateIndex(name: "ix_visits_conversation_id", table: "visits", column: "conversation_id");
            migrationBuilder.CreateIndex(name: "ix_visits_day", table: "visits", column: "day");
            migrationBuilder.CreateIndex(name: "ix_equipment_conversation_id", table: "equipment", column: "conversation_id");
            migrationBuilder.CreateIndex(name: "ix_equipment_next_service_on", table: "equipment", column: "next_service_on");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "bot_settings");
            migrationBuilder.DropTable(name: "equipment");
            migrationBuilder.DropTable(name: "visits");
            migrationBuilder.DropTable(name: "quotes");

            migrationBuilder.DropColumn(name: "status", table: "leads");
            migrationBuilder.DropColumn(name: "suggestion", table: "leads");
            migrationBuilder.DropColumn(name: "interest_id", table: "leads");
            migrationBuilder.DropColumn(name: "colony", table: "leads");
            migrationBuilder.DropColumn(name: "place_type", table: "leads");
            migrationBuilder.DropColumn(name: "location", table: "leads");
            migrationBuilder.DropColumn(name: "device", table: "leads");
            migrationBuilder.DropColumn(name: "channel", table: "leads");
        }
    }
}
