using System.ComponentModel.DataAnnotations;
using Linkly.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Linkly.Web.Pages;

public class IndexModel(LinksApiClient apiClient) : PageModel
{
    [BindProperty]
    [Required(ErrorMessage = "Please enter a URL to shorten.")]
    [Url(ErrorMessage = "Invalid URL format.")]
    public string UrlToShorten { get; set; } = string.Empty;

    public string? ShortenedUrl { get; set; }
    
    public string? ErrorMessage { get; set; }

    public void OnGet() { }

    public async Task<IActionResult> OnPostShortenAsync()
    {
        if (!ModelState.IsValid)
            return Page();

        try
        {
            var result = await apiClient.ShortenUrlAsync(UrlToShorten);

            if (result.IsSuccess)
                ShortenedUrl = result.ShortenedUrl;
            else
                ErrorMessage = result.ErrorMessage;
        }
        catch (Exception ex)
        {
            ErrorMessage = $"An error occurred while shortening the URL: {ex.Message}";
        }

        return Page();
    }
}
