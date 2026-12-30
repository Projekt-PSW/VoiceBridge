using Google.Cloud.Firestore;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    public class FirestoreRoomRepository : IRoomRepository
    {
        private const string RoomsCollection = "rooms";
        private const string InviteCodesCollection = "invite-codes";

        private readonly FirestoreDb _firestore;

        public FirestoreRoomRepository(FirestoreDb firestore)
        {
            _firestore = firestore;
        }

        public async Task<bool> TryCreateAsync(Room room)
        {
            DocumentReference roomRef = _firestore.Collection(RoomsCollection).Document(room.Id);
            DocumentReference codeRef = _firestore.Collection(InviteCodesCollection).Document(room.InviteCode);

            return await _firestore.RunTransactionAsync(async transaction =>
            {
                DocumentSnapshot codeSnapshot = await transaction.GetSnapshotAsync(codeRef);
                if (codeSnapshot.Exists)
                    return false;

                transaction.Create(codeRef, new Dictionary<string, object>
                {
                    { "roomId", room.Id },
                    { "expiresAt", ToTimestamp(room.ExpiresAtUtc) }
                });
                transaction.Create(roomRef, ToDocument(room));
                return true;
            });
        }

        public async Task<Room?> GetByIdAsync(string roomId)
        {
            DocumentSnapshot snapshot = await _firestore.Collection(RoomsCollection).Document(roomId).GetSnapshotAsync();
            return snapshot.Exists ? FromSnapshot(snapshot) : null;
        }

        public async Task<Room?> GetByInviteCodeAsync(string inviteCode)
        {
            DocumentSnapshot codeSnapshot = await _firestore.Collection(InviteCodesCollection).Document(inviteCode).GetSnapshotAsync();
            if (!codeSnapshot.Exists)
                return null;

            return await GetByIdAsync(codeSnapshot.GetValue<string>("roomId"));
        }

        public async Task<AddParticipantResult> AddParticipantAsync(string roomId, Participant participant)
        {
            DocumentReference roomRef = _firestore.Collection(RoomsCollection).Document(roomId);

            return await _firestore.RunTransactionAsync(async transaction =>
            {
                DocumentSnapshot snapshot = await transaction.GetSnapshotAsync(roomRef);
                if (!snapshot.Exists)
                    return AddParticipantResult.RoomNotFound;

                Room room = FromSnapshot(snapshot);
                if (room.Participants.Count >= room.MaxParticipants)
                    return AddParticipantResult.RoomFull;

                room.Participants.Add(participant);
                transaction.Update(roomRef, "participants", ParticipantsToList(room.Participants));
                return AddParticipantResult.Added;
            });
        }

        public async Task<bool> RemoveParticipantAsync(string roomId, string participantId)
        {
            DocumentReference roomRef = _firestore.Collection(RoomsCollection).Document(roomId);

            return await _firestore.RunTransactionAsync(async transaction =>
            {
                DocumentSnapshot snapshot = await transaction.GetSnapshotAsync(roomRef);
                if (!snapshot.Exists)
                    return false;

                Room room = FromSnapshot(snapshot);
                if (room.Participants.RemoveAll(p => p.Id == participantId) == 0)
                    return false;

                transaction.Update(roomRef, "participants", ParticipantsToList(room.Participants));
                return true;
            });
        }

        private static Dictionary<string, object> ToDocument(Room room) => new()
        {
            { "id", room.Id },
            { "inviteCode", room.InviteCode },
            { "status", room.Status.ToString() },
            { "createdAt", ToTimestamp(room.CreatedAtUtc) },
            { "expiresAt", ToTimestamp(room.ExpiresAtUtc) },
            { "maxParticipants", room.MaxParticipants },
            { "participants", ParticipantsToList(room.Participants) }
        };

        private static List<object> ParticipantsToList(IEnumerable<Participant> participants) =>
            participants.Select(p => (object)new Dictionary<string, object>
            {
                { "id", p.Id },
                { "nick", p.Nick },
                { "languageCode", p.LanguageCode },
                { "tokenHash", p.TokenHash },
                { "joinedAt", ToTimestamp(p.JoinedAtUtc) },
                { "isCreator", p.IsCreator }
            }).ToList();

        private static Room FromSnapshot(DocumentSnapshot snapshot)
        {
            var room = new Room
            {
                Id = snapshot.GetValue<string>("id"),
                InviteCode = snapshot.GetValue<string>("inviteCode"),
                CreatedAtUtc = snapshot.GetValue<Timestamp>("createdAt").ToDateTime(),
                ExpiresAtUtc = snapshot.GetValue<Timestamp>("expiresAt").ToDateTime(),
                MaxParticipants = snapshot.GetValue<int>("maxParticipants"),
                Status = Enum.TryParse<RoomStatus>(snapshot.GetValue<string>("status"), out var status) ? status : RoomStatus.Open
            };

            if (snapshot.ContainsField("participants"))
            {
                var raw = snapshot.GetValue<List<object>>("participants");
                if (raw != null)
                {
                    foreach (var item in raw)
                    {
                        if (item is Dictionary<string, object> d)
                        {
                            room.Participants.Add(new Participant
                            {
                                Id = d.GetValueOrDefault("id")?.ToString() ?? "",
                                Nick = d.GetValueOrDefault("nick")?.ToString() ?? "",
                                LanguageCode = d.GetValueOrDefault("languageCode")?.ToString() ?? "",
                                TokenHash = d.GetValueOrDefault("tokenHash")?.ToString() ?? "",
                                JoinedAtUtc = d.GetValueOrDefault("joinedAt") is Timestamp joined ? joined.ToDateTime() : default,
                                IsCreator = d.GetValueOrDefault("isCreator") is bool creator && creator
                            });
                        }
                    }
                }
            }

            return room;
        }

        private static Timestamp ToTimestamp(DateTime utc) =>
            Timestamp.FromDateTime(utc.Kind == DateTimeKind.Utc ? utc : DateTime.SpecifyKind(utc, DateTimeKind.Utc));
    }
}
