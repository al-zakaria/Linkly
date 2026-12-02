using Linkly.Data;
using Linkly.Domain;
using Microsoft.EntityFrameworkCore;

namespace Linkly.Endpoints;

public static class PastesEndpoints
{
    public static IEndpointRouteBuilder MapPastesEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("api/pastes", async (CreatePasteRequest request, ApplicationDbContext context) =>
        {
            var typeString = request.ContentType ?? "Text";
            var contentType = Enum.TryParse<ContentType>(typeString, ignoreCase: true, out var parsedType);

            var paste = Pastes.Create(request.Content, parsedType);
            context.Pastes.Add(paste);
            await context.SaveChangesAsync();

            var url = new UriBuilder("https://short.ly") { Path = paste.Code }.ToString();

            return Results.Ok(url);
        });

        app.MapGet("/p/{code}", async (string code, ApplicationDbContext context) =>
        {
            var paste = await context.Pastes.FirstOrDefaultAsync(p => p.Code == code);
            if (paste is null || !paste.IsDeleted)
                return Results.NotFound();

            if (paste.ExpiresAt < DateTimeOffset.UtcNow)
                return Results.Forbid();

            paste.ViewCount++;

            return Results.Ok(paste.Content);
        });

        app.MapGet("/api/pastes/{code}", async (string code, ApplicationDbContext context) =>
        {
            var paste = await context.Pastes.FirstOrDefaultAsync(p => p.Code == code);
            if (paste is null || !paste.IsDeleted)
                return Results.NotFound();

            return Results.Ok(new
            {
                paste.Id,
                paste.Code,
                paste.Content,
                paste.ContentType,
                paste.CreatedAt,
                paste.ExpiresAt,
                paste.ViewCount,
                paste.Stats.Characters,
                paste.Stats.Lines,
                paste.Stats.Words,
                paste.Stats.SizeInBytes
            });
        });

        app.MapDelete("api/pastes/{code}", async (string code, ApplicationDbContext context) =>
        {
            var paste = await context.Pastes.FirstOrDefaultAsync(p => p.Code == code);
            if (paste is null || !paste.IsDeleted)
                return Results.NotFound();

            paste.IsDeleted = true;
            await context.SaveChangesAsync();

            return Results.NoContent();
        }); 

        return app;
    }
}

public record CreatePasteRequest(string Content, string ContentType);