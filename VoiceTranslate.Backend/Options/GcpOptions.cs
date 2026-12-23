namespace VoiceTranslate.Backend.Options
{
    
    public class GcpOptions
    {
        public const string SectionName = "Gcp";

        
        public string ProjectId { get; set; } = string.Empty;

        
        public string DatabaseId { get; set; } = "(default)";
    }
}
