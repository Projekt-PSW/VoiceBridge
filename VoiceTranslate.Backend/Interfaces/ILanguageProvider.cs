using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Interfaces
{
    
    public interface ILanguageProvider
    {
        Task<IReadOnlyList<LanguageInfo>> GetSupportedLanguagesAsync();
    }
}
