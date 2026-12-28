using Google.Cloud.Speech.V1;
using Google.Cloud.Translation.V2;
using VoiceTranslate.Backend.Interfaces;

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

        public async Task<string> ProcessTranscriptionAsync(string base64Audio, string languageCode)
        {
            var response = await _speech.RecognizeAsync(new RecognitionConfig {
                Encoding = RecognitionConfig.Types.AudioEncoding.WebmOpus,
                SampleRateHertz = 48000,
                LanguageCode = languageCode
            }, RecognitionAudio.FromBytes(Convert.FromBase64String(base64Audio)));

            string text = response.Results.FirstOrDefault()?.Alternatives.FirstOrDefault()?.Transcript ?? "";

            if (string.IsNullOrEmpty(text)) return "[Nie wykryto mowy]";

            if (languageCode != "pl-PL") {
                var translation = await _translator.TranslateTextAsync(text, Google.Cloud.Translation.V2.LanguageCodes.Polish);
                text = translation.TranslatedText;
            }

            return text;
        }
    }
}