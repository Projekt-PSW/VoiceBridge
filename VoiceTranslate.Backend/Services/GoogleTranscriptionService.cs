using Google.Cloud.Speech.V1;
using Google.Cloud.Translation.V2;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Services
{
    public class GoogleTranscriptionService : ITranscriptionService
    {
        private readonly SpeechClient _speech;
        private readonly TranslationClient _translator;

        public GoogleTranscriptionService(SpeechClient speech, TranslationClient translator)
        {
            _speech = speech;
            _translator = translator;
        }

        public async Task<string> ProcessTranscriptionAsync(string base64Audio, string languageCode, AudioFormat? format = null)
        {
            var audioFormat = format ?? AudioFormat.Default;

            var config = new RecognitionConfig {
                Encoding = MapEncoding(audioFormat.Encoding),
                LanguageCode = languageCode
            };

            if (audioFormat.SampleRateHertz > 0)
            {
                config.SampleRateHertz = audioFormat.SampleRateHertz;
            }

            var response = await _speech.RecognizeAsync(config, RecognitionAudio.FromBytes(Convert.FromBase64String(base64Audio)));

            string text = response.Results.FirstOrDefault()?.Alternatives.FirstOrDefault()?.Transcript ?? "";

            if (string.IsNullOrEmpty(text)) return "[Nie wykryto mowy]";

            if (languageCode != "pl-PL") {
                var translation = await _translator.TranslateTextAsync(text, Google.Cloud.Translation.V2.LanguageCodes.Polish);
                text = translation.TranslatedText;
            }

            return text;
        }

        private static RecognitionConfig.Types.AudioEncoding MapEncoding(string encoding) =>
            encoding.Trim().ToUpperInvariant() switch
            {
                AudioFormat.WebmOpus => RecognitionConfig.Types.AudioEncoding.WebmOpus,
                AudioFormat.OggOpus => RecognitionConfig.Types.AudioEncoding.OggOpus,
                AudioFormat.Linear16 => RecognitionConfig.Types.AudioEncoding.Linear16,
                AudioFormat.Flac => RecognitionConfig.Types.AudioEncoding.Flac,
                _ => throw new ArgumentException($"Nieobsługiwane kodowanie audio: {encoding}", nameof(encoding))
            };
    }
}
