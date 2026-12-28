namespace VoiceTranslate.Backend.Models
{
    public record AudioFormat(string Encoding, int SampleRateHertz)
    {
        public const string WebmOpus = "WEBM_OPUS";
        public const string OggOpus = "OGG_OPUS";
        public const string Linear16 = "LINEAR16";
        public const string Flac = "FLAC";

        public static readonly AudioFormat Default = new(WebmOpus, 48000);

        private static readonly string[] SupportedEncodings = { WebmOpus, OggOpus, Linear16, Flac };

        public static IReadOnlyList<string> Supported => SupportedEncodings;

        public static bool IsSupported(string? encoding) =>
            !string.IsNullOrWhiteSpace(encoding) &&
            SupportedEncodings.Contains(encoding.Trim().ToUpperInvariant());

        public static bool IsValidSampleRate(int hertz) => hertz == 0 || (hertz >= 8000 && hertz <= 48000);
    }
}
