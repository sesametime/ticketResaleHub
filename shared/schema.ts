import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  password: varchar("password"), // For local authentication
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phone: varchar("phone"),
  isAdmin: boolean("is_admin").default(false),
  authProvider: varchar("auth_provider").default("local"), // 'local', 'google', 'replit'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Events table
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  venue: varchar("venue", { length: 255 }).notNull(),
  date: timestamp("date").notNull(),
  imageUrl: varchar("image_url"),
  price: decimal("price", { precision: 10, scale: 2 }),
  totalTickets: integer("total_tickets").notNull().default(999999),
  availableTickets: integer("available_tickets").notNull().default(0),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sell queue (waiting list for sellers)
export const sellQueue = pgTable("sell_queue", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  eventId: integer("event_id").notNull().references(() => events.id),
  ticketCount: integer("ticket_count").notNull(),
  pricePerTicket: decimal("price_per_ticket", { precision: 10, scale: 2 }).notNull(),
  phone: varchar("phone").notNull(),
  position: integer("position").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Buy queue (waiting list for buyers)
export const buyQueue = pgTable("buy_queue", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  eventId: integer("event_id").notNull().references(() => events.id),
  ticketCount: integer("ticket_count").notNull(),
  maxPricePerTicket: decimal("max_price_per_ticket", { precision: 10, scale: 2 }).notNull(),
  phone: varchar("phone").notNull(),
  position: integer("position").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chats table
export const chats = pgTable("chats", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  buyerId: varchar("buyer_id").notNull().references(() => users.id),
  ticketCount: integer("ticket_count").notNull(),
  isGroupChat: boolean("is_group_chat").default(false),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat participants (linking sellers and buyers to chats)
export const chatParticipants = pgTable("chat_participants", {
  id: serial("id").primaryKey(),
  chatId: integer("chat_id").notNull().references(() => chats.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  phone: varchar("phone").notNull(),
  ticketCount: integer("ticket_count"), // For sellers, how many tickets they contribute
  role: varchar("role", { length: 20 }).notNull(), // 'buyer' or 'seller'
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  chatId: integer("chat_id").notNull().references(() => chats.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  messageType: varchar("message_type", { length: 20 }).default("text"), // 'text', 'system'
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  createdEvents: many(events),
  sellQueues: many(sellQueue),
  buyQueues: many(buyQueue),
  chatParticipants: many(chatParticipants),
  messages: many(messages),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  creator: one(users, {
    fields: [events.createdBy],
    references: [users.id],
  }),
  sellQueues: many(sellQueue),
  buyQueues: many(buyQueue),
  chats: many(chats),
}));

export const sellQueueRelations = relations(sellQueue, ({ one }) => ({
  user: one(users, {
    fields: [sellQueue.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [sellQueue.eventId],
    references: [events.id],
  }),
}));

export const buyQueueRelations = relations(buyQueue, ({ one }) => ({
  user: one(users, {
    fields: [buyQueue.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [buyQueue.eventId],
    references: [events.id],
  }),
}));

export const chatsRelations = relations(chats, ({ one, many }) => ({
  event: one(events, {
    fields: [chats.eventId],
    references: [events.id],
  }),
  buyer: one(users, {
    fields: [chats.buyerId],
    references: [users.id],
  }),
  participants: many(chatParticipants),
  messages: many(messages),
}));

export const chatParticipantsRelations = relations(chatParticipants, ({ one }) => ({
  chat: one(chats, {
    fields: [chatParticipants.chatId],
    references: [chats.id],
  }),
  user: one(users, {
    fields: [chatParticipants.userId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  chat: one(chats, {
    fields: [messages.chatId],
    references: [chats.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  totalTickets: true,
  availableTickets: true,
}).extend({
  date: z.string().transform((str) => new Date(str)),
  price: z.number().optional(),
  totalTickets: z.number().optional().default(999999),
  availableTickets: z.number().optional().default(0),
});

export const insertSellQueueSchema = createInsertSchema(sellQueue).omit({
  id: true,
  position: true,
  createdAt: true,
}).extend({
  pricePerTicket: z.number().transform((num) => num.toString()),
});

export const insertBuyQueueSchema = createInsertSchema(buyQueue).omit({
  id: true,
  position: true,
  createdAt: true,
}).extend({
  maxPricePerTicket: z.number().transform((num) => num.toString()),
});

export const insertChatSchema = createInsertSchema(chats).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type SellQueue = typeof sellQueue.$inferSelect;
export type InsertSellQueue = z.infer<typeof insertSellQueueSchema>;
export type BuyQueue = typeof buyQueue.$inferSelect;
export type InsertBuyQueue = z.infer<typeof insertBuyQueueSchema>;
export type Chat = typeof chats.$inferSelect;
export type InsertChat = z.infer<typeof insertChatSchema>;
export type ChatParticipant = typeof chatParticipants.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
