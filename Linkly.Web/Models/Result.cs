namespace Linkly.Web.Models;

public record ShortenedResult(bool IsSuccess, string? ShortenedUrl = null, string? ErrorMessage = null);