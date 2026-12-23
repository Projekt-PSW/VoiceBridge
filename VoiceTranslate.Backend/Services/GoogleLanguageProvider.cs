using Google.Cloud.Translation.V2;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    
    public class GoogleLanguageProvider : ILanguageProvider
    {
        private readonly TranslationClient _translationClient;

        public GoogleLanguageProvider(TranslationClient translationClient)
        {
            _translationClient = translationClient;
        }

        public async Task<IReadOnlyList<LanguageInfo>> GetSupportedLanguagesAsync()
        {
            var languages = await _translationClient.ListLanguagesAsync(target: "pl");
            return languages
                .Select(l => new LanguageInfo(
                    l.Code,
                    !string.IsNullOrEmpty(l.Name)
                        ? char.ToUpper(l.Name[0]) + l.Name.Substring(1)
                        : l.Name))
                .ToList();
        }
    }
}
