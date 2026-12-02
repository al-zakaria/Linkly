using Microsoft.EntityFrameworkCore;
using Linkly.Domain;
using Linkly.Data;

public static class LinksEndpoints
{
    public static IEndpointRouteBuilder MapLinksEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("api/links", async (string url, ApplicationDbContext context) =>
        {
            var link = Link.Create(url);
            context.Links.Add(link);
            await context.SaveChangesAsync();

            var shortenedLink = new UriBuilder("https://short.ly") { Path = link.Code }.ToString();

            return Results.Ok(shortenedLink);
        });

        app.MapGet("/{code}", async (string code, ApplicationDbContext context) =>
        {
            var link = await context.Links.FirstOrDefaultAsync(l => l.Code == code);
            if (link is null || !link.IsDeleted)
                return Results.NotFound();

            if (link.ExpiresAt < DateTimeOffset.UtcNow)
                return Results.Forbid();

            link.ClickCount++;

            return Results.Redirect(link.OriginalUrl);  
        });

        app.MapGet("/api/links/{code}", async (string code, ApplicationDbContext context) =>
        {
            var link = await context.Links.FirstOrDefaultAsync(l => l.Code == code);
            if (link is null || !link.IsDeleted)
                return Results.NotFound();

            return Results.Ok(new
            {
                link.Id,
                link.Code,
                link.OriginalUrl,
                link.ClickCount,
                link.CreatedAt,
                link.ExpiresAt
            });
        });

        app.MapDelete("api/links/{code}", async (string code, ApplicationDbContext context) =>
        {
            var link = await context.Links.FirstOrDefaultAsync(l => l.Code == code);
            if (link is null || !link.IsDeleted)
                return Results.NotFound();

            link.IsDeleted = true;
            await context.SaveChangesAsync();

            return Results.NoContent();
        });

        return app;
    }
}