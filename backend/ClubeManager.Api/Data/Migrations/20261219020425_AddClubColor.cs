using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClubeManager.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddClubColor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Color",
                table: "clubs",
                type: "character varying(7)",
                maxLength: 7,
                nullable: true,
                defaultValue: "#8b5cf6");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Color",
                table: "clubs");
        }
    }
}
