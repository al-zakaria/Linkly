using Linkly.Data;
using Microsoft.EntityFrameworkCore;

namespace Linkly.Endpoints;

public static class ClicksEndpoints
{
    public static IEndpointRouteBuilder MapClicksEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/clicks", async (ApplicationDbContext context) =>
        {
            var clicksEvents = await context.ClickEvents
                .AsNoTracking()
                .ToListAsync();
            
            return Results.Ok(clicksEvents);
        });

        app.MapGet("api/clicks/{id}", async (Guid id, ApplicationDbContext context) =>
        {
            var clickEvent = await context.ClickEvents
                .AsNoTracking()
                .FirstOrDefaultAsync(@event => @event.Id == id);

            if (clickEvent is null)
                return Results.NotFound("Click event not found.");

            return Results.Ok(clickEvent);
        });

        return app;
    }
}
