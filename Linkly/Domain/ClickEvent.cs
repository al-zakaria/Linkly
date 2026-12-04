namespace Linkly.Domain;

public class ClickEvent
{
    public Guid Id { get; set; }
    public Guid ContentId { get; set; }
    public DateTimeOffset ClickedAt { get; set; }
    public string? Country { get; set; }
    public string? UserAgent { get; set; }
    public string? Referrer { get; set; }
    public string? IpAddress { get; set; }

    public static ClickEvent Create(Guid contentId, string? country, string? userAgent, string? referrer, string? ipAddress)
    {
        return new ClickEvent
        {
            Id = Guid.NewGuid(),
            ContentId = contentId,
            ClickedAt = DateTimeOffset.UtcNow,
            Country = country,
            UserAgent = userAgent,
            Referrer = referrer,
            IpAddress = ipAddress
        };
    }
}
