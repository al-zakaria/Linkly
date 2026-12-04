using Linkly.Data;
using Linkly.Domain;
using Linkly.Endpoints.Services;
using Microsoft.EntityFrameworkCore;

namespace Linkly.Endpoints;

public static class PastesEndpoints
{
    public static IEndpointRouteBuilder MapPastesEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("api/pastes", async (CreatePasteRequest request, ApplicationDbContext context, HttpRequest Request) =>
        {
            var typeString = request.ContentType;
            var contentType = Enum.TryParse<PasteContentType>(typeString, ignoreCase: true, out var parsedType);
            if (!contentType)
                return Results.BadRequest("Invalid content type. Allowed values are 'Text', 'Code', or 'Markdown'.");

            var paste = Paste.Create(request.Content, parsedType);
            context.Pastes.Add(paste);
            await context.SaveChangesAsync();

            var shortUrl = $"{Request.Scheme}://{Request.Host}/{paste.Code}";

            return Results.Ok(shortUrl);
        });

        app.MapGet("/p/{code}", async (string code, ApplicationDbContext context, UserMetaDataService service) =>
        {
            var paste = await context.Pastes.FirstOrDefaultAsync(p => p.Code == code);
            if (paste is null || paste.IsDeleted)
                return Results.NotFound();

            if (paste.ExpiresAt < DateTimeOffset.UtcNow)
                return Results.StatusCode(StatusCodes.Status410Gone);

            paste.ViewCount++;

            var clickEvent = ClickEvent.Create(
                paste.Id, 
                service.GetCountry(), 
                service.GetUserAgent(), 
                service.GetReferrer(), 
                service.GetIpAddress()
            );
            context.ClickEvents.Add(clickEvent);

            await context.SaveChangesAsync();

            return Results.Ok(paste.Content);
        });

        app.MapGet("/api/pastes/{code}", async (string code, ApplicationDbContext context) =>
        {
            var paste = await context.Pastes.FirstOrDefaultAsync(p => p.Code == code);
            if (paste is null || paste.IsDeleted)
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
            if (paste is null || paste.IsDeleted)
                return Results.NotFound();

            paste.IsDeleted = true;
            await context.SaveChangesAsync();

            return Results.NoContent();
        }); 

        return app;
    }
}

public record CreatePasteRequest(string Content, string ContentType);