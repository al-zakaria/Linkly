using Microsoft.EntityFrameworkCore;
using Linkly.Domain;

namespace Linkly.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)  
{
    public DbSet<Link> Links => Set<Link>();
    public DbSet<Pastes> Pastes => Set<Pastes>();
}   
