namespace Linkly.Endpoints.Services;

public class UserMetaDataService(HttpContext httpContext)
{
    public string? GetCountry() =>
        httpContext.Request.Headers["X-Country"].FirstOrDefault();

    public string? GetUserLanguage() =>
        httpContext.Request.Headers.AcceptLanguage.ToString();

    public string? GetUserAgent() =>
        httpContext.Request.Headers.UserAgent.ToString();

    public string? GetReferrer() =>
        httpContext.Request.Headers.Referer.ToString();

    public string? GetIpAddress()
    {
        string? ipAddress = httpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (string.IsNullOrEmpty(ipAddress))
            ipAddress = httpContext.Connection.RemoteIpAddress?.ToString();

        return ipAddress;
    }
}
