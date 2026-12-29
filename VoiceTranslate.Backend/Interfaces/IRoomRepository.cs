using VoiceTranslate.Backend.Models;

namespace VoiceTranslate.Backend.Interfaces
{
    public enum AddParticipantResult
    {
        Added,
        RoomNotFound,
        RoomFull
    }

    public interface IRoomRepository
    {
        Task<bool> TryCreateAsync(Room room);

        Task<Room?> GetByIdAsync(string roomId);

        Task<Room?> GetByInviteCodeAsync(string inviteCode);

        Task<AddParticipantResult> AddParticipantAsync(string roomId, Participant participant);

        Task<bool> RemoveParticipantAsync(string roomId, string participantId);
    }
}