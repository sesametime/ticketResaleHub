import { Badge } from "@/components/ui/badge";
import { ChatWithDetails } from "@/types";

interface ChatCardProps {
  chat: ChatWithDetails;
  currentUserId: string;
  onClick: () => void;
}

export default function ChatCard({ chat, currentUserId, onClick }: ChatCardProps) {
  const otherParticipants = chat.participants.filter(p => p.userId !== currentUserId);
  const isCompleted = chat.isCompleted;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `hace ${diffDays}d`;
    } else if (diffHours > 0) {
      return `hace ${diffHours}h`;
    } else {
      return 'hace poco';
    }
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  };

  return (
    <div 
      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
      onClick={onClick}
    >
      {chat.isGroupChat ? (
        <div className="mb-3">
          <div className="flex items-center space-x-2 mb-2">
            <Badge variant="outline" className="bg-blue-100 text-blue-800">
              Chat Grupal
            </Badge>
            <span className="text-xs text-gray-500">
              {otherParticipants.length} {otherParticipants.length === 1 ? 'vendedor' : 'vendedores'}
            </span>
          </div>
          <h4 className="font-medium text-gray-900 text-sm mb-1">{chat.event.title}</h4>
          <p className="text-xs text-gray-600">{chat.ticketCount} entradas necesarias</p>
        </div>
      ) : (
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-medium">
                {getInitials(otherParticipants[0]?.user.firstName, otherParticipants[0]?.user.lastName)}
              </span>
            </div>
            <div>
              <p className="font-medium text-gray-900 text-sm">
                {otherParticipants[0]?.user.firstName} {otherParticipants[0]?.user.lastName}
              </p>
              <p className="text-xs text-gray-500">{otherParticipants[0]?.phone}</p>
            </div>
          </div>
          <Badge variant="outline" className="bg-green-100 text-green-800">
            {chat.buyerId === currentUserId ? 'Vendedor' : 'Comprador'}
          </Badge>
        </div>
      )}

      {chat.isGroupChat && (
        <div className="space-y-2 mb-3">
          {otherParticipants.map((participant) => (
            <div key={participant.id} className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                <span className="text-white text-xs">
                  {getInitials(participant.user.firstName, participant.user.lastName)}
                </span>
              </div>
              <span className="text-xs text-gray-600">
                {participant.user.firstName} {participant.user.lastName}
              </span>
              <span className="text-xs text-gray-500">{participant.phone}</span>
            </div>
          ))}
        </div>
      )}

      {!chat.isGroupChat && (
        <div className="mb-3">
          <h4 className="font-medium text-gray-900 text-sm mb-1">{chat.event.title}</h4>
          <p className="text-xs text-gray-600">
            {chat.ticketCount} {chat.ticketCount === 1 ? 'entrada' : 'entradas'}
            {otherParticipants[0]?.ticketCount && ` - €${(Number(otherParticipants[0].ticketCount) * 100).toFixed(0)} cada una`}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
        <span>Última actividad</span>
        <span>{formatTime(chat.createdAt)}</span>
      </div>

      {isCompleted ? (
        <div className="bg-green-50 text-green-700 text-xs p-2 rounded">
          <span className="inline-block mr-1">✓</span>
          Venta completada
        </div>
      ) : (
        <div className="flex items-center justify-end">
          <Badge variant="destructive" className="bg-error text-white">
            Activo
          </Badge>
        </div>
      )}
    </div>
  );
}
