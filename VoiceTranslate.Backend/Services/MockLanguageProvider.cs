using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    
    public class MockLanguageProvider : ILanguageProvider
    {
        private static readonly IReadOnlyList<LanguageInfo> Languages = new List<LanguageInfo>
        {
            new("pl", "Polski"),
            new("en", "Angielski"),
            new("de", "Niemiecki"),
            new("fr", "Francuski"),
            new("es", "Hiszpański"),
            new("it", "Włoski"),
            new("uk", "Ukraiński"),
            new("cs", "Czeski")
        };

        public Task<IReadOnlyList<LanguageInfo>> GetSupportedLanguagesAsync() => Task.FromResult(Languages);
    }
}
