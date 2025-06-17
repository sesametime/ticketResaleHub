import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ticket, Users, MessageCircle, Crown, Bell, ChevronDown, Search } from "lucide-react";
import EventCard from "@/components/EventCard";
import WaitingListCard from "@/components/WaitingListCard";
import ChatCard from "@/components/ChatCard";
import CreateEventModal from "@/components/CreateEventModal";
import SellTicketModal from "@/components/SellTicketModal";
import BuyTicketModal from "@/components/BuyTicketModal";
import ChatModal from "@/components/ChatModal";
import { EventWithCounts, SellQueueEntry, BuyQueueEntry, ChatWithDetails } from "@/types";

export default function Home() {
  const { user: authUser, isAuthenticated, isLoading } = useAuth();
  const user = authUser as any; // Type assertion to fix typing issues
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventWithCounts | null>(null);
  const [selectedChat, setSelectedChat] = useState<ChatWithDetails | null>(null);
  const [activeSection, setActiveSection] = useState("events");
  const [modals, setModals] = useState({
    createEvent: false,
    sellTicket: false,
    buyTicket: false,
    chat: false,
  });

  // Handle URL hash changes for navigation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') || 'events';
      setActiveSection(hash);
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Fetch events
  const { data: events = [], isLoading: eventsLoading } = useQuery<EventWithCounts[]>({
    queryKey: ["/api/events"],
    retry: false,
  });

  // Fetch user queues
  const { data: userQueues } = useQuery<{
    sellQueues: SellQueueEntry[];
    buyQueues: BuyQueueEntry[];
  }>({
    queryKey: ["/api/user/queues"],
    retry: false,
  });

  // Fetch user chats
  const { data: userChats = [] } = useQuery<ChatWithDetails[]>({
    queryKey: ["/api/chats"],
    retry: false,
  });

  // Filter events
  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.venue.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const openModal = (modalName: keyof typeof modals, event?: EventWithCounts, chat?: ChatWithDetails) => {
    if (event) setSelectedEvent(event);
    if (chat) setSelectedChat(chat);
    setModals(prev => ({ ...prev, [modalName]: true }));
  };

  const closeModal = (modalName: keyof typeof modals) => {
    setModals(prev => ({ ...prev, [modalName]: false }));
    setSelectedEvent(null);
    setSelectedChat(null);
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  };

  const unreadChatsCount = userChats.filter(chat => !chat.isCompleted).length;

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Ticket className="text-primary text-2xl" />
                <h1 className="text-xl font-semibold text-gray-900">TicketExchange</h1>
              </div>
            </div>
            
            <nav className="hidden md:flex items-center space-x-6">
              <a 
                href="#events" 
                className={`transition-colors ${activeSection === 'events' ? 'text-primary font-medium' : 'text-gray-700 hover:text-primary'}`}
              >
                Eventos
              </a>
              <a 
                href="#my-tickets" 
                className={`transition-colors ${activeSection === 'my-tickets' ? 'text-primary font-medium' : 'text-gray-700 hover:text-primary'}`}
              >
                Mis Entradas
              </a>
              <a 
                href="#waiting-lists" 
                className={`transition-colors ${activeSection === 'waiting-lists' ? 'text-primary font-medium' : 'text-gray-700 hover:text-primary'}`}
              >
                Listas de Espera
              </a>
              <button 
                onClick={() => window.location.hash = '#chats'}
                className={`transition-colors relative ${activeSection === 'chats' ? 'text-primary font-medium' : 'text-gray-700 hover:text-primary'}`}
              >
                Chats
                {unreadChatsCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-error text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {unreadChatsCount}
                  </span>
                )}
              </button>
            </nav>

            <div className="flex items-center space-x-3">
              <button className="relative p-2 text-gray-600 hover:text-primary transition-colors">
                <Bell className="text-lg" />
                {unreadChatsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-error text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {unreadChatsCount}
                  </span>
                )}
              </button>
              
              <div className="flex items-center space-x-2 bg-gray-100 rounded-lg px-3 py-2">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {getInitials(user?.firstName, user?.lastName)}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {user?.firstName} {user?.lastName}
                </span>
                <button 
                  onClick={() => window.location.href = '/api/logout'}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <ChevronDown className="text-xs" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Admin Controls */}
        {user?.isAdmin && activeSection === 'events' && (
          <div className="mb-8 bg-blue-50 border-l-4 border-primary p-4 rounded-r-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Crown className="text-primary" />
                <span className="font-medium text-primary">Panel de Administrador</span>
              </div>
              <Button 
                onClick={() => openModal('createEvent')}
                className="bg-primary hover:bg-blue-700 text-white"
              >
                <Ticket className="mr-2 h-4 w-4" />
                Crear Evento
              </Button>
            </div>
          </div>
        )}

        {/* Events Section */}
        {activeSection === 'events' && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">Eventos Disponibles</h2>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Buscar eventos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              </div>

            </div>
          </div>

          {eventsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="h-96 animate-pulse">
                  <div className="h-48 bg-gray-300"></div>
                  <CardContent className="p-6">
                    <div className="h-4 bg-gray-300 rounded mb-2"></div>
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onSell={() => openModal('sellTicket', event)}
                  onBuy={() => openModal('buyTicket', event)}
                />
              ))}
            </div>
          )}
        </div>
        )}

        {/* My Tickets Section */}
        {activeSection === 'my-tickets' && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Mis Entradas</h2>
          
          {/* Active Tickets */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Entradas Compradas</h3>
            <div className="space-y-4">
              {userChats?.filter(chat => chat.isCompleted).length ? (
                userChats.filter(chat => chat.isCompleted).map((chat) => (
                  <div key={chat.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium text-gray-900">{chat.event.title}</h4>
                        <p className="text-sm text-gray-600">{chat.event.venue}</p>
                        <p className="text-sm text-gray-600">{new Date(chat.event.date).toLocaleDateString('es-ES')}</p>
                        <p className="text-sm text-primary font-medium">{chat.ticketCount} entrada(s)</p>
                      </div>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        Completado
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No tienes entradas compradas aún.</p>
              )}
            </div>
          </div>

          {/* Transaction History */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Historial de Transacciones</h3>
            <div className="space-y-4">
              {userChats?.length ? (
                userChats.map((chat) => (
                  <div key={chat.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium text-gray-900">{chat.event.title}</h4>
                        <p className="text-sm text-gray-600">{chat.ticketCount} entrada(s)</p>
                        <p className="text-sm text-gray-600">{new Date(chat.createdAt).toLocaleDateString('es-ES')}</p>
                      </div>
                      <Badge variant={chat.isCompleted ? "default" : "secondary"}>
                        {chat.isCompleted ? 'Completado' : 'En proceso'}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No hay transacciones aún.</p>
              )}
            </div>
          </div>
        </div>
        )}

        {/* Waiting Lists Section */}
        {activeSection === 'waiting-lists' && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Mis Listas de Espera</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          
          {/* Selling Queue */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Users className="text-secondary mr-2" />
                Mis Listas de Venta
              </h3>
              <Badge variant="secondary" className="bg-secondary bg-opacity-10 text-secondary">
                {userQueues?.sellQueues?.length || 0} activas
              </Badge>
            </div>

            <div className="space-y-4">
              {userQueues?.sellQueues?.length ? (
                userQueues.sellQueues.map((queue) => (
                  <WaitingListCard
                    key={queue.id}
                    queue={queue}
                    type="sell"
                    onLeave={() => {
                      // Handle leave queue
                    }}
                  />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Users className="mx-auto h-12 w-12 mb-2" />
                  <p className="text-sm">No tienes entradas en venta</p>
                </div>
              )}
            </div>
          </div>

          {/* Buying Queue */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Search className="text-primary mr-2" />
                Mis Listas de Compra
              </h3>
              <Badge variant="outline" className="bg-primary bg-opacity-10 text-primary">
                {userQueues?.buyQueues?.length || 0} activas
              </Badge>
            </div>

            <div className="space-y-4">
              {userQueues?.buyQueues?.length ? (
                userQueues.buyQueues.map((queue) => (
                  <WaitingListCard
                    key={queue.id}
                    queue={queue}
                    type="buy"
                    onLeave={() => {
                      // Handle leave queue
                    }}
                  />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Search className="mx-auto h-12 w-12 mb-2" />
                  <p className="text-sm">No estás buscando entradas</p>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
        )}

        {/* Chats Section */}
        {activeSection === 'chats' && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Mis Chats</h2>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <MessageCircle className="text-primary mr-2" />
                Chats Activos
              </h3>
              <Badge variant="outline" className="bg-gray-100 text-gray-700">
                {userChats.length} conversaciones
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {userChats.length ? (
                userChats.map((chat) => (
                  <ChatCard
                    key={chat.id}
                    chat={chat}
                    currentUserId={user?.id || ''}
                    onClick={() => openModal('chat', undefined, chat)}
                  />
                ))
              ) : (
                <div className="col-span-full text-center py-8 text-gray-500">
                  <MessageCircle className="mx-auto h-12 w-12 mb-2" />
                  <p className="text-sm">No tienes chats activos</p>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

      </main>

      {/* Modals */}
      <CreateEventModal 
        open={modals.createEvent} 
        onClose={() => closeModal('createEvent')} 
      />
      
      <SellTicketModal 
        open={modals.sellTicket} 
        onClose={() => closeModal('sellTicket')} 
        event={selectedEvent}
      />
      
      <BuyTicketModal 
        open={modals.buyTicket} 
        onClose={() => closeModal('buyTicket')} 
        event={selectedEvent}
      />
      
      <ChatModal 
        open={modals.chat} 
        onClose={() => closeModal('chat')} 
        chat={selectedChat}
        currentUserId={user?.id || ''}
      />
    </div>
  );
}
