import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { ChatWithDetails, MessageWithSender } from "@/types";
import { Send, Check, AlertTriangle, X } from "lucide-react";

interface ChatModalProps {
  open: boolean;
  onClose: () => void;
  chat: ChatWithDetails | null;
  currentUserId: string;
}

export default function ChatModal({ open, onClose, chat, currentUserId }: ChatModalProps) {
  const [messageText, setMessageText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch chat messages
  const { data: messages = [], isLoading } = useQuery<MessageWithSender[]>({
    queryKey: ['/api/chats', chat?.id, 'messages'],
    enabled: !!chat?.id && open,
  });

  // WebSocket for real-time messaging
  const { sendMessage, messages: wsMessages } = useWebSocket(chat?.id, currentUserId);

  // Combine API messages with WebSocket messages
  const allMessages = [...messages, ...wsMessages];

  // Mark chat as completed mutation
  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!chat) return;
      await apiRequest('POST', `/api/chats/${chat.id}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chats'] });
      toast({
        title: "Venta marcada como completada",
        description: "El chat ha sido marcado como completado exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo marcar la venta como completada.",
        variant: "destructive",
      });
    },
  });

  // Send message
  const handleSendMessage = () => {
    if (!messageText.trim() || !chat) return;
    
    sendMessage(messageText);
    setMessageText("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages]);

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!chat) return null;

  const otherParticipants = chat.participants.filter(p => p.userId !== currentUserId);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl h-5/6 flex flex-col">
        {/* Chat Header */}
        <DialogHeader className="border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>{chat.event.title}</DialogTitle>
              <p className="text-sm text-gray-600">
                Conversación sobre {chat.ticketCount} {chat.ticketCount === 1 ? 'entrada' : 'entradas'}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Participants */}
        <div className="px-1 py-3 bg-gray-50 border-b border-gray-200">
          <p className="text-xs font-medium text-gray-500 mb-2">PARTICIPANTES</p>
          <div className="flex items-center space-x-4 flex-wrap gap-2">
            {chat.participants.map((participant) => (
              <div key={participant.id} className="flex items-center space-x-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  participant.userId === currentUserId ? 'bg-primary' : 'bg-secondary'
                }`}>
                  <span className="text-white text-xs">
                    {getInitials(participant.user.firstName, participant.user.lastName)}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-medium">
                    {participant.user.firstName} {participant.user.lastName}
                    {participant.userId === currentUserId && ' (Tú)'}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">{participant.phone}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="text-center text-gray-500">Cargando mensajes...</div>
          ) : (
            allMessages.map((message, index) => (
              <div key={message.id || `ws-${index}`}>
                {message.messageType === 'system' ? (
                  <div className="flex justify-center">
                    <div className="bg-gray-100 text-gray-600 text-xs px-3 py-2 rounded-full">
                      {message.content}
                    </div>
                  </div>
                ) : message.senderId === currentUserId ? (
                  <div className="flex items-start space-x-3 justify-end">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1 justify-end">
                        <span className="text-xs text-gray-500">
                          {formatTime(message.createdAt)}
                        </span>
                        <span className="text-sm font-medium text-gray-900">Tú</span>
                      </div>
                      <div className="bg-primary text-white p-3 rounded-lg max-w-md ml-auto">
                        <p className="text-sm">{message.content}</p>
                      </div>
                    </div>
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-medium">
                        {getInitials(message.sender?.firstName, message.sender?.lastName)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-medium">
                        {getInitials(message.sender?.firstName, message.sender?.lastName)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-medium text-gray-900">
                          {message.sender?.firstName} {message.sender?.lastName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatTime(message.createdAt)}
                        </span>
                      </div>
                      <div className="bg-gray-100 text-gray-900 p-3 rounded-lg max-w-md">
                        <p className="text-sm">{message.content}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        {!chat.isCompleted && (
          <div className="p-6 border-t border-gray-200">
            <div className="flex space-x-3 mb-3">
              <Input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Escribe tu mensaje..."
                className="flex-1"
              />
              <Button 
                onClick={handleSendMessage}
                disabled={!messageText.trim()}
                className="bg-primary hover:bg-blue-700 text-white"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="flex items-center justify-between">
              <Button
                onClick={() => completeMutation.mutate()}
                disabled={completeMutation.isPending}
                className="bg-success hover:bg-green-600 text-white"
              >
                <Check className="mr-2 h-4 w-4" />
                {completeMutation.isPending ? 'Marcando...' : 'Marcar Venta Completada'}
              </Button>
              
              <Button variant="ghost" className="text-error hover:bg-red-50">
                <AlertTriangle className="mr-2 h-4 w-4" />
                Reportar Problema
              </Button>
            </div>
          </div>
        )}

        {chat.isCompleted && (
          <div className="p-6 border-t border-gray-200">
            <div className="bg-green-50 text-green-700 text-center p-3 rounded-lg">
              <Check className="inline-block mr-2 h-4 w-4" />
              Esta venta ha sido marcada como completada
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
