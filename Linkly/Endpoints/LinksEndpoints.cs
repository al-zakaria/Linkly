using Microsoft.EntityFrameworkCore;
using Linkly.Domain;
using Linkly.Data;
using Linkly.Endpoints.Services;

public static class LinksEndpoints
{
    public static IEndpointRouteBuilder MapLinksEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("api/links", async (string url, ApplicationDbContext context, HttpRequest Request) =>
        {
            var uri = Uri.TryCreate(url, UriKind.Absolute, out var validatedUri);
            if (!uri)
                return Results.BadRequest("Invalid URL format.");

            var link = Link.Create(url);
            context.Links.Add(link);
            await context.SaveChangesAsync();

            var shortUrl = $"{Request.Scheme}://{Request.Host}/{link.Code}";

            return Results.Ok(shortUrl);
        });

        app.MapGet("/{code}", async (string code, ApplicationDbContext context, UserMetaDataService service) =>
        {
            var link = await context.Links.FirstOrDefaultAsync(l => l.Code == code);
            if (link is null || link.IsDeleted)
                return Results.NotFound();

            if (link.ExpiresAt < DateTimeOffset.UtcNow)
                return Results.StatusCode(StatusCodes.Status410Gone);

            link.ClickCount++;

            var clickEvent = ClickEvent.Create(
                link.Id, 
                service.GetCountry(), 
                service.GetUserAgent(), 
                service.GetReferrer(), 
                service.GetIpAddress()
            );
            context.ClickEvents.Add(clickEvent);

            await context.SaveChangesAsync();

            return Results.Redirect(link.OriginalUrl);  
        });

        app.MapGet("/api/links/{code}", async (string code, ApplicationDbContext context) =>
        {
            var link = await context.Links.FirstOrDefaultAsync(l => l.Code == code);
            if (link is null || link.IsDeleted)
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
            if (link is null || link.IsDeleted)
                return Results.NotFound();

            link.IsDeleted = true;
            await context.SaveChangesAsync();

            return Results.NoContent();
        });

        return app;
    }
}