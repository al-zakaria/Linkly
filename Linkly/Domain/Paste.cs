using Linkly.Endpoints.Services;

namespace Linkly.Domain;

public class Paste
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public PasteContentType ContentType { get; set; } = PasteContentType.Text;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ExpiresAt { get; set; } = DateTimeOffset.UtcNow.AddDays(7);
    public int ViewCount { get; set; } = 0;
    public PasteStats Stats { get; set; } = null!;
    public bool IsDeleted { get; set; } = false;

    public static Paste Create(string content, PasteContentType contentType)
    {
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("Content cannot be empty.", nameof(content));

        return new Paste
        {
            Id = Guid.NewGuid(),
            Content = content,
            ContentType = contentType,
            Code = CodeGeneratorService.GenerateRandomCode(6),
            Stats = new PasteStats(content)
        };
    }

    private Paste() {} 

    public class PasteStats
    {
        public int Characters { get; set; }
        public int Lines { get; set; }
        public int Words { get; set; }
        public int SizeInBytes { get; set; }

        public PasteStats(string content)
        {
            var lines = 0;
            foreach (var _ in content.AsSpan().EnumerateLines())
                lines++;
            
            Characters = content.Length;
            Lines = lines;
            Words = content.Split([ ' ', '\n', '\r' ], StringSplitOptions.RemoveEmptyEntries).Length;
            SizeInBytes = System.Text.Encoding.UTF8.GetByteCount(content);
        }


        private PasteStats() { }
    }
}

public enum PasteContentType
{
    Text,
    Markdown,
    Code
}