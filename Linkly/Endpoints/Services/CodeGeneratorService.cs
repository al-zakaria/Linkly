using System.Security.Cryptography;

namespace Linkly.Endpoints.Services;

public static class CodeGeneratorService
{
    public static string GenerateRandomCode(int length)
    {
        const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

        return RandomNumberGenerator.GetString(chars, length);
    }
}
