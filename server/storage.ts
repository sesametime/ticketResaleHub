import {
  users,
  events,
  sellQueue,
  buyQueue,
  chats,
  chatParticipants,
  messages,
  type User,
  type UpsertUser,
  type Event,
  type InsertEvent,
  type SellQueue,
  type InsertSellQueue,
  type BuyQueue,
  type InsertBuyQueue,
  type Chat,
  type InsertChat,
  type ChatParticipant,
  type Message,
  type InsertMessage,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, gt, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Event operations
  createEvent(event: InsertEvent): Promise<Event>;
  getEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  updateEventTicketCounts(eventId: number, availableChange: number): Promise<void>;

  // Queue operations
  joinSellQueue(sellData: InsertSellQueue): Promise<SellQueue>;
  joinBuyQueue(buyData: InsertBuyQueue): Promise<BuyQueue>;
  leaveSellQueue(userId: string, eventId: number): Promise<void>;
  leaveBuyQueue(userId: string, eventId: number): Promise<void>;
  getUserSellQueues(userId: string): Promise<(SellQueue & { event: Event })[]>;
  getUserBuyQueues(userId: string): Promise<(BuyQueue & { event: Event })[]>;
  getSellQueueForEvent(eventId: number): Promise<(SellQueue & { user: User })[]>;
  getBuyQueueForEvent(eventId: number): Promise<(BuyQueue & { user: User })[]>;
  updateQueuePositions(eventId: number, queueType: 'sell' | 'buy'): Promise<void>;
  deactivateSellQueueEntries(sellQueueIds: number[]): Promise<void>;
  deactivateBuyQueueEntry(buyQueueId: number): Promise<void>;

  // Chat operations
  createChat(chatData: InsertChat): Promise<Chat>;
  addChatParticipant(chatId: number, userId: string, phone: string, role: string, ticketCount?: number): Promise<ChatParticipant>;
  getUserChats(userId: string): Promise<(Chat & { event: Event; participants: (ChatParticipant & { user: User })[] })[]>;
  getChatMessages(chatId: number): Promise<(Message & { sender: User })[]>;
  sendMessage(messageData: InsertMessage): Promise<Message>;
  markChatCompleted(chatId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Event operations
  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async getEvents(): Promise<Event[]> {
    return await db.select().from(events).orderBy(desc(events.date));
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async updateEventTicketCounts(eventId: number, availableChange: number): Promise<void> {
    await db
      .update(events)
      .set({
        availableTickets: sql`${events.availableTickets} + ${availableChange}`,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId));
  }

  // Queue operations
  async joinSellQueue(sellData: InsertSellQueue): Promise<SellQueue> {
    // Get the next position in the queue
    const [maxPosition] = await db
      .select({ max: sql<number>`COALESCE(MAX(${sellQueue.position}), 0)` })
      .from(sellQueue)
      .where(and(eq(sellQueue.eventId, sellData.eventId), eq(sellQueue.isActive, true)));

    const position = (maxPosition?.max || 0) + 1;

    const [newEntry] = await db
      .insert(sellQueue)
      .values({ ...sellData, position })
      .returning();

    // Update event available tickets
    await this.updateEventTicketCounts(sellData.eventId, sellData.ticketCount);

    return newEntry;
  }

  async joinBuyQueue(buyData: InsertBuyQueue): Promise<BuyQueue> {
    // Get the next position in the queue
    const [maxPosition] = await db
      .select({ max: sql<number>`COALESCE(MAX(${buyQueue.position}), 0)` })
      .from(buyQueue)
      .where(and(eq(buyQueue.eventId, buyData.eventId), eq(buyQueue.isActive, true)));

    const position = (maxPosition?.max || 0) + 1;

    const [newEntry] = await db
      .insert(buyQueue)
      .values({ ...buyData, position })
      .returning();

    return newEntry;
  }

  async leaveSellQueue(userId: string, eventId: number): Promise<void> {
    const [entry] = await db
      .select()
      .from(sellQueue)
      .where(and(
        eq(sellQueue.userId, userId),
        eq(sellQueue.eventId, eventId),
        eq(sellQueue.isActive, true)
      ));

    if (entry) {
      await db
        .update(sellQueue)
        .set({ isActive: false })
        .where(eq(sellQueue.id, entry.id));

      // Update event available tickets
      await this.updateEventTicketCounts(eventId, -entry.ticketCount);

      // Reorder positions
      await this.updateQueuePositions(eventId, 'sell');
    }
  }

  async leaveBuyQueue(userId: string, eventId: number): Promise<void> {
    await db
      .update(buyQueue)
      .set({ isActive: false })
      .where(and(
        eq(buyQueue.userId, userId),
        eq(buyQueue.eventId, eventId),
        eq(buyQueue.isActive, true)
      ));

    // Reorder positions
    await this.updateQueuePositions(eventId, 'buy');
  }

  async getUserSellQueues(userId: string): Promise<(SellQueue & { event: Event })[]> {
    return await db
      .select()
      .from(sellQueue)
      .innerJoin(events, eq(sellQueue.eventId, events.id))
      .where(and(eq(sellQueue.userId, userId), eq(sellQueue.isActive, true)))
      .orderBy(asc(sellQueue.position))
      .then(rows => rows.map(row => ({ ...row.sell_queue, event: row.events })));
  }

  async getUserBuyQueues(userId: string): Promise<(BuyQueue & { event: Event })[]> {
    return await db
      .select()
      .from(buyQueue)
      .innerJoin(events, eq(buyQueue.eventId, events.id))
      .where(and(eq(buyQueue.userId, userId), eq(buyQueue.isActive, true)))
      .orderBy(asc(buyQueue.position))
      .then(rows => rows.map(row => ({ ...row.buy_queue, event: row.events })));
  }

  async getSellQueueForEvent(eventId: number): Promise<(SellQueue & { user: User })[]> {
    return await db
      .select()
      .from(sellQueue)
      .innerJoin(users, eq(sellQueue.userId, users.id))
      .where(and(eq(sellQueue.eventId, eventId), eq(sellQueue.isActive, true)))
      .orderBy(asc(sellQueue.position))
      .then(rows => rows.map(row => ({ ...row.sell_queue, user: row.users })));
  }

  async getBuyQueueForEvent(eventId: number): Promise<(BuyQueue & { user: User })[]> {
    return await db
      .select()
      .from(buyQueue)
      .innerJoin(users, eq(buyQueue.userId, users.id))
      .where(and(eq(buyQueue.eventId, eventId), eq(buyQueue.isActive, true)))
      .orderBy(asc(buyQueue.position))
      .then(rows => rows.map(row => ({ ...row.buy_queue, user: row.users })));
  }

  async updateQueuePositions(eventId: number, queueType: 'sell' | 'buy'): Promise<void> {
    const table = queueType === 'sell' ? sellQueue : buyQueue;
    
    const activeEntries = await db
      .select()
      .from(table)
      .where(and(eq(table.eventId, eventId), eq(table.isActive, true)))
      .orderBy(asc(table.createdAt));

    for (let i = 0; i < activeEntries.length; i++) {
      await db
        .update(table)
        .set({ position: i + 1 })
        .where(eq(table.id, activeEntries[i].id));
    }
  }

  async deactivateSellQueueEntries(sellQueueIds: number[]): Promise<void> {
    if (sellQueueIds.length === 0) return;
    
    // Use IN clause instead of ANY array syntax
    const placeholders = sellQueueIds.map(() => '?').join(',');
    await db
      .update(sellQueue)
      .set({ isActive: false })
      .where(sql`${sellQueue.id} IN (${sql.raw(sellQueueIds.join(','))})`);
  }

  async deactivateBuyQueueEntry(buyQueueId: number): Promise<void> {
    await db
      .update(buyQueue)
      .set({ isActive: false })
      .where(eq(buyQueue.id, buyQueueId));
  }

  // Chat operations
  async createChat(chatData: InsertChat): Promise<Chat> {
    const [newChat] = await db.insert(chats).values(chatData).returning();
    return newChat;
  }

  async addChatParticipant(chatId: number, userId: string, phone: string, role: string, ticketCount?: number): Promise<ChatParticipant> {
    const [participant] = await db
      .insert(chatParticipants)
      .values({
        chatId,
        userId,
        phone,
        role,
        ticketCount,
      })
      .returning();
    return participant;
  }

  async getUserChats(userId: string): Promise<(Chat & { event: Event; participants: (ChatParticipant & { user: User })[] })[]> {
    const userChats = await db
      .select()
      .from(chats)
      .innerJoin(events, eq(chats.eventId, events.id))
      .innerJoin(chatParticipants, eq(chats.id, chatParticipants.chatId))
      .where(eq(chatParticipants.userId, userId))
      .orderBy(desc(chats.createdAt));

    const chatIds = [...new Set(userChats.map(row => row.chats.id))];
    
    const results = [];
    for (const chatId of chatIds) {
      const chat = userChats.find(row => row.chats.id === chatId);
      if (!chat) continue;

      const participants = await db
        .select()
        .from(chatParticipants)
        .innerJoin(users, eq(chatParticipants.userId, users.id))
        .where(eq(chatParticipants.chatId, chatId))
        .then(rows => rows.map(row => ({ ...row.chat_participants, user: row.users })));

      results.push({
        ...chat.chats,
        event: chat.events,
        participants,
      });
    }

    return results;
  }

  async getChatMessages(chatId: number): Promise<(Message & { sender: User })[]> {
    return await db
      .select()
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.chatId, chatId))
      .orderBy(asc(messages.createdAt))
      .then(rows => rows.map(row => ({ ...row.messages, sender: row.users })));
  }

  async sendMessage(messageData: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(messageData).returning();
    return newMessage;
  }

  async markChatCompleted(chatId: number): Promise<void> {
    await db
      .update(chats)
      .set({ isCompleted: true })
      .where(eq(chats.id, chatId));
  }
}

export const storage = new DatabaseStorage();
