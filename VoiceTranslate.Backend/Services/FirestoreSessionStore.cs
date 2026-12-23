using Google.Cloud.Firestore;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    
    public class FirestoreSessionStore : ISessionStore
    {
        private const string CollectionName = "transcription-sessions";
        private readonly FirestoreDb _firestore;

        public FirestoreSessionStore(FirestoreDb firestore)
        {
            _firestore = firestore;
        }

        public async Task<string> CreateSessionAsync()
        {
            string sessionId = Guid.NewGuid().ToString();
            DocumentReference sessionRef = _firestore.Collection(CollectionName).Document(sessionId);

            var sessionData = new Dictionary<string, object>
            {
                { "sessionId", sessionId },
                { "createdAt", FieldValue.ServerTimestamp },
                { "transcriptions", new List<object>() }
            };

            await sessionRef.SetAsync(sessionData);
            return sessionId;
        }

        public async Task AddTranscriptionAsync(string sessionId, string timestamp, string content)
        {
            DocumentReference sessionRef = _firestore.Collection(CollectionName).Document(sessionId);

            var newItem = new Dictionary<string, object>
            {
                { "timestamp", timestamp },
                { "content", content }
            };

            await sessionRef.UpdateAsync("transcriptions", FieldValue.ArrayUnion(newItem));
        }

        public async Task<IReadOnlyList<TranscriptionItem>?> GetHistoryAsync(string sessionId)
        {
            DocumentReference sessionRef = _firestore.Collection(CollectionName).Document(sessionId);
            DocumentSnapshot snapshot = await sessionRef.GetSnapshotAsync();

            if (!snapshot.Exists)
                return null;

            var resultList = new List<TranscriptionItem>();

            if (snapshot.ContainsField("transcriptions"))
            {
                var rawTranscriptions = snapshot.GetValue<List<object>>("transcriptions");
                if (rawTranscriptions != null)
                {
                    foreach (var item in rawTranscriptions)
                    {
                        if (item is Dictionary<string, object> dict)
                        {
                            resultList.Add(new TranscriptionItem
                            {
                                Timestamp = dict.ContainsKey("timestamp") ? dict["timestamp"]?.ToString() ?? "" : "",
                                Content = dict.ContainsKey("content") ? dict["content"]?.ToString() ?? "" : ""
                            });
                        }
                    }
                }
            }

            return resultList;
        }
    }
}
