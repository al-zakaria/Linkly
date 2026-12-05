namespace Linkly.Web.Models;

public class EnpointsUrls
{
    public string BaseUrl { get; set; } = string.Empty;

    public string ShortUrlEndpoint { get; set; } = string.Empty;
    public string RedirectToOriginalUrlEndpoint { get; set; } = string.Empty;
    public string GetLinkInfoEndpoint { get; set; } = string.Empty;
    public string DeleteLinkEndpoint { get; set; } = string.Empty;

    public string CreatePasteEndpoint { get; set; } = string.Empty;
    public string RenderPasteEndpoint { get; set; } = string.Empty;
    public string GetPasteInfoEndpoint { get; set; } = string.Empty;
    public string DeletePasteEndpoint { get; set; } = string.Empty;

    public string ViewDashboardEndpoint { get; set; } = string.Empty;

}
