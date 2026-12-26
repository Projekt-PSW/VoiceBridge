using Microsoft.AspNetCore.Mvc;
using System;
using System.Threading.Tasks;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Controllers
{
    [ApiController]
    [Route("api/transcription")]
    public class TranscriptionController : ControllerBase
    {
        private readonly ITranscriptionService _service;
        private readonly ILanguageProvider _languages;
        private readonly ISessionStore _sessions;

        public TranscriptionController(ITranscriptionService service, ILanguageProvider languages, ISessionStore sessions)
        {
            _service = service;
            _languages = languages;
            _sessions = sessions;
        }

        [HttpGet("supported-languages")]
        public async Task<IActionResult> GetSupportedLanguages()
        {
            try
            {
                var languages = await _languages.GetSupportedLanguagesAsync();
                var result = languages.Select(l => new { code = l.Code, name = l.Name });
                return Ok(result);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BŁĄD POBIERANIA JĘZYKÓW: {ex.Message}");
                return StatusCode(500, new { message = "Nie udało się pobrać listy języków.", error = ex.Message });
            }
        }

        [HttpGet("start-session")]
        public async Task<IActionResult> StartSession()
        {
            try
            {
                string sessionId = await _sessions.CreateSessionAsync();
                return Ok(new { sessionId = sessionId });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BŁĄD TWORZENIA SESJI: {ex.ToString()}");
                return StatusCode(500, new { message = "Nie udało się zainicjalizować sesji.", error = ex.Message });
            }
        }

        [HttpPost("process")]
        public async Task<IActionResult> Process([FromBody] TranscriptionRequest request)
        {
            if (string.IsNullOrEmpty(request.SessionId))
                return BadRequest("Brak identyfikatora sesji.");

            if (string.IsNullOrEmpty(request.AudioContent))
                return BadRequest("Puste audio");

            if (!AudioFormat.IsSupported(request.AudioEncoding))
                return BadRequest($"Nieobsługiwany format audio: {request.AudioEncoding}. Obsługiwane: {string.Join(", ", AudioFormat.Supported)}.");

            if (!AudioFormat.IsValidSampleRate(request.SampleRateHertz))
                return BadRequest("Nieprawidłowa częstotliwość próbkowania (dozwolone 0 albo 8000–48000 Hz).");

            try
            {
                var audioFormat = new AudioFormat(request.AudioEncoding.Trim().ToUpperInvariant(), request.SampleRateHertz);
                var recognizedText = await _service.ProcessTranscriptionAsync(request.AudioContent, request.LanguageCode, audioFormat);

                if (string.IsNullOrWhiteSpace(recognizedText))
                {
                    return Ok(new { text = "" });
                }

                DateTime localTime = DateTime.UtcNow.AddMinutes(-request.TimezoneOffset);

                await _sessions.AddTranscriptionAsync(request.SessionId, localTime.ToString("HH:mm:ss"), recognizedText.Trim());
                return Ok(new { text = recognizedText });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"PEŁNY BŁĄD PROCESU TRANSKRYPCJI: {ex.ToString()}");
                return StatusCode(500, new { message = "Wystąpił błąd podczas przetwarzania transkrypcji.", exception = ex.Message });
            }
        }

        [HttpGet("session-history/{sessionId}")]
        public async Task<IActionResult> GetSessionHistory(string sessionId)
        {
            try
            {
                var history = await _sessions.GetHistoryAsync(sessionId);

                if (history == null)
                    return NotFound(new { message = "Podana sesja nie istnieje." });

                return Ok(history);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BŁĄD POBIERANIA HISTORII SESJI: {ex.ToString()}");
                return StatusCode(500, new { message = "Błąd pobierania historii z bazy danych.", error = ex.Message });
            }
        }
    }
}
