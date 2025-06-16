import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertEventSchema,
  insertSellQueueSchema,
  insertBuyQueueSchema,
  insertMessageSchema,
} from "@shared/schema";
import { z } from "zod";

interface WebSocketClient extends WebSocket {
  userId?: string;
  chatId?: number;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const chatClients = new Map<number, Set<WebSocketClient>>();

  wss.on('connection', (ws: WebSocketClient, req) => {
    console.log('WebSocket client connected');

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'join_chat') {
          ws.userId = message.userId;
          ws.chatId = message.chatId;
          
          if (!chatClients.has(message.chatId)) {
            chatClients.set(message.chatId, new Set());
          }
          chatClients.get(message.chatId)!.add(ws);
        }

        if (message.type === 'send_message' && ws.userId && ws.chatId) {
          // Save message to database
          const newMessage = await storage.sendMessage({
            chatId: ws.chatId,
            senderId: ws.userId,
            content: message.content,
            messageType: 'text',
          });

          // Get full message with sender info
          const fullMessage = await storage.getChatMessages(ws.chatId);
          const savedMessage = fullMessage[fullMessage.length - 1];

          // Broadcast to all clients in this chat
          const chatClientSet = chatClients.get(ws.chatId);
          if (chatClientSet) {
            chatClientSet.forEach(client => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({
                  type: 'new_message',
                  message: savedMessage,
                }));
              }
            });
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (ws.chatId && chatClients.has(ws.chatId)) {
        chatClients.get(ws.chatId)!.delete(ws);
        if (chatClients.get(ws.chatId)!.size === 0) {
          chatClients.delete(ws.chatId);
        }
      }
    });
  });

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Event routes
  app.get('/api/events', async (req, res) => {
    try {
      const events = await storage.getEvents();
      
      // Add queue counts for each event
      const eventsWithCounts = await Promise.all(
        events.map(async (event) => {
          const sellQueues = await storage.getSellQueueForEvent(event.id);
          const buyQueues = await storage.getBuyQueueForEvent(event.id);
          
          return {
            ...event,
            sellersCount: sellQueues.length,
            buyersCount: buyQueues.length,
          };
        })
      );
      
      res.json(eventsWithCounts);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.post('/api/events', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventData = insertEventSchema.parse({
        ...req.body,
        createdBy: userId,
      });

      const event = await storage.createEvent(eventData);
      res.json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  // Queue routes
  app.post('/api/sell-queue', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sellData = insertSellQueueSchema.parse({
        ...req.body,
        userId,
      });

      const queueEntry = await storage.joinSellQueue(sellData);
      res.json(queueEntry);
    } catch (error) {
      console.error("Error joining sell queue:", error);
      res.status(500).json({ message: "Failed to join sell queue" });
    }
  });

  app.post('/api/buy-queue', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const buyData = insertBuyQueueSchema.parse({
        ...req.body,
        userId,
      });

      const queueEntry = await storage.joinBuyQueue(buyData);
      
      // Try to match with sellers
      await matchBuyerWithSellers(queueEntry, storage, chatClients);
      
      res.json(queueEntry);
    } catch (error) {
      console.error("Error joining buy queue:", error);
      res.status(500).json({ message: "Failed to join buy queue" });
    }
  });

  app.delete('/api/sell-queue/:eventId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const eventId = parseInt(req.params.eventId);
      
      await storage.leaveSellQueue(userId, eventId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error leaving sell queue:", error);
      res.status(500).json({ message: "Failed to leave sell queue" });
    }
  });

  app.delete('/api/buy-queue/:eventId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const eventId = parseInt(req.params.eventId);
      
      await storage.leaveBuyQueue(userId, eventId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error leaving buy queue:", error);
      res.status(500).json({ message: "Failed to leave buy queue" });
    }
  });

  app.get('/api/user/queues', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sellQueues = await storage.getUserSellQueues(userId);
      const buyQueues = await storage.getUserBuyQueues(userId);
      
      res.json({ sellQueues, buyQueues });
    } catch (error) {
      console.error("Error fetching user queues:", error);
      res.status(500).json({ message: "Failed to fetch user queues" });
    }
  });

  // Chat routes
  app.get('/api/chats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const chats = await storage.getUserChats(userId);
      res.json(chats);
    } catch (error) {
      console.error("Error fetching chats:", error);
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  app.get('/api/chats/:chatId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const chatId = parseInt(req.params.chatId);
      const messages = await storage.getChatMessages(chatId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/chats/:chatId/complete', isAuthenticated, async (req: any, res) => {
    try {
      const chatId = parseInt(req.params.chatId);
      await storage.markChatCompleted(chatId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking chat completed:", error);
      res.status(500).json({ message: "Failed to mark chat completed" });
    }
  });

  return httpServer;
}

// Complex matching algorithm
async function matchBuyerWithSellers(buyRequest: any, storage: any, chatClients: Map<number, Set<WebSocketClient>>) {
  const sellQueues = await storage.getSellQueueForEvent(buyRequest.eventId);
  
  if (sellQueues.length === 0) return;

  // First, try to find exact match
  const exactMatch = sellQueues.find(seller => 
    seller.ticketCount === buyRequest.ticketCount &&
    Number(seller.pricePerTicket) <= Number(buyRequest.maxPricePerTicket)
  );

  if (exactMatch) {
    // Create chat with exact match
    const chat = await storage.createChat({
      eventId: buyRequest.eventId,
      buyerId: buyRequest.userId,
      ticketCount: buyRequest.ticketCount,
      isGroupChat: false,
    });

    await storage.addChatParticipant(chat.id, buyRequest.userId, buyRequest.phone, 'buyer');
    await storage.addChatParticipant(chat.id, exactMatch.userId, exactMatch.phone, 'seller', exactMatch.ticketCount);

    // Deactivate the matched entries
    await storage.deactivateSellQueueEntries([exactMatch.id]);
    await storage.deactivateBuyQueueEntry(buyRequest.id);

    // Update event tickets
    await storage.updateEventTicketCounts(buyRequest.eventId, -exactMatch.ticketCount);

    // Update queue positions
    await storage.updateQueuePositions(buyRequest.eventId, 'sell');
    await storage.updateQueuePositions(buyRequest.eventId, 'buy');

    // Send system message
    await storage.sendMessage({
      chatId: chat.id,
      senderId: 'system',
      content: `Chat created - ${exactMatch.user.firstName || 'Seller'} has ${exactMatch.ticketCount} ticket(s) available`,
      messageType: 'system',
    });

    return;
  }

  // If no exact match, combine multiple sellers
  let remainingTickets = buyRequest.ticketCount;
  const selectedSellers = [];
  
  for (const seller of sellQueues) {
    if (remainingTickets <= 0) break;
    if (Number(seller.pricePerTicket) > Number(buyRequest.maxPricePerTicket)) continue;
    
    const ticketsToTake = Math.min(seller.ticketCount, remainingTickets);
    selectedSellers.push({ ...seller, ticketsToTake });
    remainingTickets -= ticketsToTake;
  }

  if (remainingTickets === 0 && selectedSellers.length > 0) {
    // Create group chat
    const chat = await storage.createChat({
      eventId: buyRequest.eventId,
      buyerId: buyRequest.userId,
      ticketCount: buyRequest.ticketCount,
      isGroupChat: selectedSellers.length > 1,
    });

    // Add buyer
    await storage.addChatParticipant(chat.id, buyRequest.userId, buyRequest.phone, 'buyer');

    // Add sellers
    for (const seller of selectedSellers) {
      await storage.addChatParticipant(chat.id, seller.userId, seller.phone, 'seller', seller.ticketsToTake);
    }

    // Deactivate matched entries
    const sellQueueIds = selectedSellers.map(s => s.id);
    await storage.deactivateSellQueueEntries(sellQueueIds);
    await storage.deactivateBuyQueueEntry(buyRequest.id);

    // Update event tickets
    const totalTickets = selectedSellers.reduce((sum, s) => sum + s.ticketsToTake, 0);
    await storage.updateEventTicketCounts(buyRequest.eventId, -totalTickets);

    // Update queue positions
    await storage.updateQueuePositions(buyRequest.eventId, 'sell');
    await storage.updateQueuePositions(buyRequest.eventId, 'buy');

    // Send system message
    const sellerNames = selectedSellers.map(s => s.user.firstName || 'Seller').join(', ');
    await storage.sendMessage({
      chatId: chat.id,
      senderId: 'system',
      content: `Group chat created - ${buyRequest.ticketCount} ticket(s) needed from: ${sellerNames}`,
      messageType: 'system',
    });
  }
}
