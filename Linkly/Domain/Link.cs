using Linkly.Endpoints.Services;

namespace Linkly.Domain;

public class Link
{
    private const int ExpirationDays = 3;

    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string OriginalUrl { get; set; } = string.Empty;
    public int ClickCount { get; set; } = 0;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ExpiresAt { get; set; } = DateTimeOffset.UtcNow.AddDays(ExpirationDays);
    public bool IsDeleted { get; set; } = false;

    public static Link Create(string originalUrl)
    {
        return new Link
        {
            Id = Guid.NewGuid(),
            OriginalUrl = originalUrl,
            Code = CodeGeneratorService.GenerateRandomCode(6),
        };
    }   
}