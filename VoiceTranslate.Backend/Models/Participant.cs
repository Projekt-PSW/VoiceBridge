namespace VoiceTranslate.Backend.Models
{
    public class Participant
    {
        public string Id { get; set; } = string.Empty;

        public string Nick { get; set; } = string.Empty;

        public string LanguageCode { get; set; } = string.Empty;

        public string TokenHash { get; set; } = string.Empty;

        public DateTime JoinedAtUtc { get; set; }

        public bool IsCreator { get; set; }

        public Participant Clone() => (Participant)MemberwiseClone();
    }
}
