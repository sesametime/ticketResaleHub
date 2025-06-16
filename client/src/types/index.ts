export interface EventWithCounts {
  id: number;
  title: string;
  description?: string;
  venue: string;
  date: string;
  category: string;
  imageUrl?: string;
  priceMin?: string;
  priceMax?: string;
  totalTickets: number;
  availableTickets: number;
  sellersCount: number;
  buyersCount: number;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface QueueEntry {
  id: number;
  userId: string;
  eventId: number;
  ticketCount: number;
  position: number;
  isActive: boolean;
  createdAt: string;
}

export interface SellQueueEntry extends QueueEntry {
  pricePerTicket: string;
  phone: string;
  event: EventWithCounts;
}

export interface BuyQueueEntry extends QueueEntry {
  maxPricePerTicket: string;
  phone: string;
  event: EventWithCounts;
}

export interface ChatParticipant {
  id: number;
  chatId: number;
  userId: string;
  phone: string;
  ticketCount?: number;
  role: string;
  joinedAt: string;
  user: {
    id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export interface ChatWithDetails {
  id: number;
  eventId: number;
  buyerId: string;
  ticketCount: number;
  isGroupChat: boolean;
  isCompleted: boolean;
  createdAt: string;
  event: EventWithCounts;
  participants: ChatParticipant[];
}

export interface MessageWithSender {
  id: number;
  chatId: number;
  senderId: string;
  content: string;
  messageType: string;
  createdAt: string;
  sender: {
    id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}
