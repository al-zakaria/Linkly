namespace Linkly.Endpoints.Services;

public class UserMetaDataService(IHttpContextAccessor httpContext)
{
    public string? GetCountry() =>
        httpContext.HttpContext?.Request.Headers["X-Country"].FirstOrDefault();

    public string? GetUserLanguage() =>
        httpContext.HttpContext?.Request.Headers.AcceptLanguage.ToString();

    public string? GetUserAgent() =>
        httpContext.HttpContext?.Request.Headers.UserAgent.ToString();

    public string? GetReferrer() =>
        httpContext.HttpContext?.Request.Headers.Referer.ToString();

    public string? GetIpAddress()
    {
        string? ipAddress = httpContext.HttpContext?.Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (string.IsNullOrEmpty(ipAddress))
            ipAddress = httpContext.HttpContext?.Connection.RemoteIpAddress?.ToString();

        return ipAddress;
    }
}
