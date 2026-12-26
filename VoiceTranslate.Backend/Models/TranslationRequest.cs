namespace VoiceTranslate.Backend.Models
{
    public class TranscriptionRequest
    {
        public string AudioContent { get; set; } = string.Empty;
        public string LanguageCode { get; set; } = "pl-PL";
        public string SessionId { get; set; } = string.Empty;

        public int TimezoneOffset { get; set; }

        public string AudioEncoding { get; set; } = AudioFormat.WebmOpus;

        public int SampleRateHertz { get; set; } = 48000;
    }
}
