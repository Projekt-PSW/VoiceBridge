using Google.Apis.Auth.OAuth2;
using Google.Cloud.Speech.V1;
using Google.Cloud.Translation.V2;
using Google.Cloud.Firestore;
using VoiceTranslate.Backend.Interfaces;
using VoiceTranslate.Backend.Options;
using VoiceTranslate.Backend.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer(); 
builder.Services.AddSwaggerGen();           

bool isCloudReady = false;
try {
    GoogleCredential.GetApplicationDefault();
    isCloudReady = true;
} catch { isCloudReady = false; }

if (isCloudReady)
{
    var gcp = builder.Configuration.GetSection(GcpOptions.SectionName).Get<GcpOptions>() ?? new GcpOptions();
    if (string.IsNullOrWhiteSpace(gcp.ProjectId))
    {
        throw new InvalidOperationException("Brak konfiguracji Gcp:ProjectId. Ustaw ją w appsettings.json albo w zmiennej środowiskowej Gcp__ProjectId.");
    }

    builder.Services.AddSingleton(SpeechClient.Create());
    builder.Services.AddSingleton(TranslationClient.Create());
    var firestoreDb = new FirestoreDbBuilder
    {
        ProjectId = gcp.ProjectId,
        DatabaseId = gcp.DatabaseId
    }.Build();

    builder.Services.AddSingleton(firestoreDb);
    builder.Services.AddScoped<ITranscriptionService, GoogleTranscriptionService>();
    builder.Services.AddSingleton<ILanguageProvider, GoogleLanguageProvider>();
    builder.Services.AddSingleton<ISessionStore, FirestoreSessionStore>();
    builder.Services.AddSingleton<IRoomRepository, FirestoreRoomRepository>();
    Console.WriteLine(">>> SYSTEM: Tryb Google Cloud");
}
else
{
    builder.Services.AddScoped<ITranscriptionService, MockTranscriptionService>();
    builder.Services.AddSingleton<ILanguageProvider, MockLanguageProvider>();
    builder.Services.AddSingleton<ISessionStore, InMemorySessionStore>();
    builder.Services.AddSingleton<IRoomRepository, InMemoryRoomRepository>();
    Console.WriteLine(">>> SYSTEM: Tryb Mockup");
}

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "VoiceTranslate API v1");
});

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.MapControllers();
app.MapFallbackToFile("frontend.html");

app.Run();