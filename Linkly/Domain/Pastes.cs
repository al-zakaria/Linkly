using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace Linkly.Domain;

public class Pastes
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public ContentType ContentType { get; set; } = ContentType.Text;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ExpiresAt { get; set; } = DateTimeOffset.UtcNow.AddDays(7);
    public int ViewCount { get; set; } = 0;
    public PasteStats Stats { get; set; } = null!;
    public bool IsDeleted { get; set; } = false;

    public static Pastes Create(string content, ContentType contentType)
    {
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("Content cannot be empty.", nameof(content));

        return new Pastes
        {
            Id = Guid.NewGuid(),
            Content = content,
            ContentType = contentType,
            Code = CodeGenerator.GenerateRandomCode(6),
            Stats = new PasteStats(content)
        };
    }

    private Pastes() {} 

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

public enum ContentType
{
    Text,
    Markdown,
    Code
}