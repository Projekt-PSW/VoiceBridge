namespace VoiceTranslate.Backend.Models
{
    public enum RoomStatus
    {
        Open = 0,

        Closed = 1
    }

    public class Room
    {
        public string Id { get; set; } = string.Empty;

        public string InviteCode { get; set; } = string.Empty;

        public RoomStatus Status { get; set; } = RoomStatus.Open;

        public DateTime CreatedAtUtc { get; set; }

        public DateTime ExpiresAtUtc { get; set; }

        public int MaxParticipants { get; set; } = 2;

        public List<Participant> Participants { get; set; } = new();

        public Room Clone() => new()
        {
            Id = Id,
            InviteCode = InviteCode,
            Status = Status,
            CreatedAtUtc = CreatedAtUtc,
            ExpiresAtUtc = ExpiresAtUtc,
            MaxParticipants = MaxParticipants,
            Participants = Participants.Select(p => p.Clone()).ToList()
        };
    }
}
