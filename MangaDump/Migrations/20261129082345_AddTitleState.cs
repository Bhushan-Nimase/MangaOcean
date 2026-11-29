using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MangaDump.Migrations
{
    /// <inheritdoc />
    public partial class AddTitleState : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TitleStates",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    UserId = table.Column<string>(type: "varchar(255)", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    TitleId = table.Column<string>(type: "varchar(36)", maxLength: 36, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    IsFollowing = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    IsLiked = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    LastChapterId = table.Column<string>(type: "varchar(36)", maxLength: 36, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    LastChapterNumber = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    LastPage = table.Column<int>(type: "int", nullable: true),
                    LastReadAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    SeenLastChapter = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TitleStates", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TitleStates_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Mangas_CreatedAt",
                table: "Mangas",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Chapters_MangaId_PublishedAt",
                table: "Chapters",
                columns: new[] { "MangaId", "PublishedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_TitleStates_UserId_IsFollowing",
                table: "TitleStates",
                columns: new[] { "UserId", "IsFollowing" });

            migrationBuilder.CreateIndex(
                name: "IX_TitleStates_UserId_IsLiked",
                table: "TitleStates",
                columns: new[] { "UserId", "IsLiked" });

            migrationBuilder.CreateIndex(
                name: "IX_TitleStates_UserId_LastReadAt",
                table: "TitleStates",
                columns: new[] { "UserId", "LastReadAt" });

            migrationBuilder.CreateIndex(
                name: "IX_TitleStates_UserId_TitleId",
                table: "TitleStates",
                columns: new[] { "UserId", "TitleId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TitleStates");

            migrationBuilder.DropIndex(
                name: "IX_Mangas_CreatedAt",
                table: "Mangas");

            migrationBuilder.DropIndex(
                name: "IX_Chapters_MangaId_PublishedAt",
                table: "Chapters");
        }
    }
}
