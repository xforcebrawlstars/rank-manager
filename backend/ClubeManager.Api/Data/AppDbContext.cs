using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Club> Clubs => Set<Club>();
    public DbSet<Member> Members => Set<Member>();
    public DbSet<Season> Seasons => Set<Season>();
    public DbSet<MemberSeasonScore> Scores => Set<MemberSeasonScore>();
    public DbSet<FooterSocialLink> FooterSocialLinks => Set<FooterSocialLink>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Club>(entity =>
        {
            entity.ToTable("clubs");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Color).HasMaxLength(7).HasDefaultValue(ClubColor.Default);
            entity.HasIndex(x => x.Name).IsUnique();
        });

        modelBuilder.Entity<Member>(entity =>
        {
            entity.ToTable("members");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(120).IsRequired();
            entity.HasIndex(x => x.Name);

            entity.HasOne(x => x.CurrentClub)
                .WithMany(club => club.Members)
                .HasForeignKey(x => x.CurrentClubId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Season>(entity =>
        {
            entity.ToTable("seasons");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(80).IsRequired();
            entity.HasIndex(x => x.Number).IsUnique();
        });

        modelBuilder.Entity<MemberSeasonScore>(entity =>
        {
            entity.ToTable("member_season_scores");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Points).IsRequired();

            entity.HasIndex(x => new { x.MemberId, x.SeasonId }).IsUnique();

            entity.HasOne(x => x.Member)
                .WithMany(member => member.Scores)
                .HasForeignKey(x => x.MemberId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Season)
                .WithMany(season => season.Scores)
                .HasForeignKey(x => x.SeasonId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Club)
                .WithMany(club => club.Scores)
                .HasForeignKey(x => x.ClubId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<FooterSocialLink>(entity =>
        {
            entity.ToTable("footer_social_links");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Platform).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Username).HasMaxLength(100).IsRequired();
            entity.Property(x => x.DisplayOrder).HasDefaultValue(0);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasIndex(x => new { x.IsActive, x.DisplayOrder });
        });
    }
}
