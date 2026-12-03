using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Linkly.Web.Pages;

public class ViewerModel : PageModel
{
    [BindProperty(SupportsGet = true)]
    public string Code { get; set; } = string.Empty;

    public void OnGet()
    {
        if (string.IsNullOrWhiteSpace(Code))
            Code = string.Empty;
    }
}
