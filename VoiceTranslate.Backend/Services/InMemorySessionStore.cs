using System.Collections.Concurrent;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    
    public class InMemorySessionStore : ISessionStore
    {
        private readonly ConcurrentDictionary<string, List<TranscriptionItem>> _sessions = new();

        public Task<string> CreateSessionAsync()
        {
            string sessionId = Guid.NewGuid().ToString();
            _sessions[sessionId] = new List<TranscriptionItem>();
            return Task.FromResult(sessionId);
        }

        public Task AddTranscriptionAsync(string sessionId, string timestamp, string content)
        {
            if (!_sessions.TryGetValue(sessionId, out var items))
                throw new KeyNotFoundException($"Sesja {sessionId} nie istnieje.");

            lock (items)
            {
                items.Add(new TranscriptionItem { Timestamp = timestamp, Content = content });
            }
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<TranscriptionItem>?> GetHistoryAsync(string sessionId)
        {
            if (!_sessions.TryGetValue(sessionId, out var items))
                return Task.FromResult<IReadOnlyList<TranscriptionItem>?>(null);

            lock (items)
            {
                return Task.FromResult<IReadOnlyList<TranscriptionItem>?>(items.ToList());
            }
        }
    }
}
