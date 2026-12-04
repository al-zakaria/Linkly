using Microsoft.EntityFrameworkCore;
using Linkly.Domain;

namespace Linkly.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)  
{
    public DbSet<Link> Links => Set<Link>();
    public DbSet<Paste> Pastes => Set<Paste>();
    public DbSet<ClickEvent> ClickEvents => Set<ClickEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Paste>(entity =>
        {
            entity.OwnsOne(p => p.Stats);
        });
    }
}   
