using Linkly.Web.Models;

namespace Linkly.Web.Services;

public class LinksApiClient(HttpClient httpClient)
{
    public async Task<ShortenedResult> ShortenUrlAsync(string originalUrl)
    {
        var encodedUrl = Uri.EscapeDataString(originalUrl);
        var response = await httpClient.PostAsync($"api/links?url={encodedUrl}", null);

        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadFromJsonAsync<string>();
            return new ShortenedResult(false, ErrorMessage: error ?? "An error occured while shortening the URL.");
        }
        
        var shortenedUrl = await response.Content.ReadFromJsonAsync<string>();

        if (string.IsNullOrWhiteSpace(shortenedUrl))
            return new ShortenedResult(false, ErrorMessage: "Server returned an empty shortened URL.");

        return new ShortenedResult(true, ShortenedUrl: shortenedUrl);
    }
}
