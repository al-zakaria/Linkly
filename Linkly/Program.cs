using Linkly.Data;
using Linkly.Endpoints;
using Linkly.Endpoints.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<UserMetaDataService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
    app.MapOpenApi();

app.UseHttpsRedirection();

app.MapLinksEndpoints();
app.MapPastesEndpoints();
app.MapClicksEndpoints();

app.MapGet("/", () => "Hello World!");

app.Run();