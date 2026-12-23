using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Interfaces
{
    
    public interface ISessionStore
    {
        
        Task<string> CreateSessionAsync();

       
        Task AddTranscriptionAsync(string sessionId, string timestamp, string content);

      
        Task<IReadOnlyList<TranscriptionItem>?> GetHistoryAsync(string sessionId);
    }
}
