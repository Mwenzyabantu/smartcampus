import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, pgEnum, index, uniqueIndex, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User role enum
export const userRoleEnum = pgEnum("user_role", ["admin", "business_owner", "event_organizer", "user"]);

// Status enums for content moderation
export const businessStatusEnum = pgEnum("business_status", ["draft", "pending", "live", "rejected", "banned"]);
export const eventStatusEnum = pgEnum("event_status", ["draft", "pending", "live", "rejected", "cancelled"]);
export const productTypeEnum = pgEnum("product_type", ["product", "service"]);
export const pricingTypeEnum = pgEnum("pricing_type", ["fixed", "starting_from", "negotiable", "free"]);
export const availabilityEnum = pgEnum("availability", ["in_stock", "out_of_stock", "limited", "available", "unavailable"]);
export const productStatusEnum = pgEnum("product_status", ["active", "paused", "draft"]);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const roomStatusEnum = pgEnum("room_status", ["free", "occupied", "unknown"]);
export const locationTypeEnum = pgEnum("location_type", ["building", "room", "business"]);

export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomNumber: text("room_number").notNull(),
  building: text("building").notNull(),
  status: roomStatusEnum("status").notNull().default("unknown"),
  distance: text("distance"),
  quietness: integer("quietness").notNull().default(5),
  groupFriendly: integer("group_friendly").notNull().default(5),
  lighting: integer("lighting").notNull().default(5),
  userId: varchar("user_id").references(() => users.id), // User who added this room
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const businesses = pgTable("businesses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  hours: text("hours").notNull(),
  description: text("description"),
  extendedDescription: text("extended_description"),
  distance: text("distance"),
  logo: text("logo"),
  coverImage: text("cover_image"),
  isOpen: boolean("is_open").default(true),
  status: businessStatusEnum("status").notNull().default("pending"),
  userId: varchar("user_id").references(() => users.id), // Business owner
  whatsapp: varchar("whatsapp"),
  phone: varchar("phone"),
  locationName: text("location_name"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  isVerified: boolean("is_verified").default(false),
  isVisible: boolean("is_visible").default(true),
  lastUpdated: timestamp("last_updated").defaultNow(),
  manualStatus: boolean("manual_status"),
  manualStatusExpiry: timestamp("manual_status_expiry"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  type: productTypeEnum("type").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  pricingType: pricingTypeEnum("pricing_type").notNull().default("fixed"),
  price: decimal("price", { precision: 10, scale: 2 }),
  offerPrice: decimal("offer_price", { precision: 10, scale: 2 }),
  availability: availabilityEnum("availability").default("in_stock"),
  stock: integer("stock"),
  duration: text("duration"),
  images: text("images").array(),
  variations: jsonb("variations").$type<Array<{ key: string; value: string }>>().default([]),
  isFeatured: boolean("is_featured").default(false),
  status: productStatusEnum("status").notNull().default("active"),
  marketingTags: text("marketing_tags").array(),
  discountPercentage: integer("discount_percentage"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const businessGallery = pgTable("business_gallery", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  imageUrl: text("image_url").notNull(),
  caption: text("caption"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
}).refine(
  (data) => {
    if (data.type === "product") {
      return data.stock !== undefined && data.stock !== null;
    }
    return true;
  },
  {
    message: "Stock is required for products",
    path: ["stock"],
  }
).refine(
  (data) => {
    if (data.type === "service") {
      return data.duration !== undefined && data.duration !== null;
    }
    return true;
  },
  {
    message: "Duration is required for services",
    path: ["duration"],
  }
);

export const insertBusinessGallerySchema = createInsertSchema(businessGallery).omit({
  id: true,
  createdAt: true,
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type BusinessGallery = typeof businessGallery.$inferSelect;
export type InsertBusinessGallery = z.infer<typeof insertBusinessGallerySchema>;

export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  organizer: text("organizer").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  location: text("location").notNull(),
  attendees: integer("attendees").notNull().default(0),
  category: text("category").notNull(),
  image: text("image"),
  status: eventStatusEnum("status").notNull().default("pending"),
  userId: varchar("user_id").references(() => users.id), // Event organizer/creator
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: locationTypeEnum("type").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  status: roomStatusEnum("status"),
  description: text("description"),
  details: text("details"),
  userId: varchar("user_id").references(() => users.id), // User who pinned this location
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const roomRatings = pgTable("room_ratings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id),
  userId: varchar("user_id").references(() => users.id),
  quietness: integer("quietness").notNull(),
  groupFriendly: integer("group_friendly").notNull(),
  lighting: integer("lighting").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const favoriteRooms = pgTable(
  "favorite_rooms",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    roomId: varchar("room_id").notNull().references(() => rooms.id, { onDelete: 'cascade' }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("unique_user_room").on(table.userId, table.roomId)],
);

export const favoriteBusinesses = pgTable(
  "favorite_businesses",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    businessId: varchar("business_id").notNull().references(() => businesses.id, { onDelete: 'cascade' }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("unique_user_business").on(table.userId, table.businessId)],
);

export const favoriteEvents = pgTable(
  "favorite_events",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    eventId: varchar("event_id").notNull().references(() => events.id, { onDelete: 'cascade' }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("unique_user_event").on(table.userId, table.eventId)],
);

export const eventAttendees = pgTable(
  "event_attendees",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
    eventId: varchar("event_id").notNull().references(() => events.id, { onDelete: 'cascade' }),
    registeredAt: timestamp("registered_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("unique_user_event_registration").on(table.userId, table.eventId)],
);

// Insert schemas
export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
  createdAt: true,
});

export const insertBusinessSchema = createInsertSchema(businesses).omit({
  id: true,
  createdAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  createdAt: true,
});

export const insertRoomRatingSchema = createInsertSchema(roomRatings).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteRoomSchema = createInsertSchema(favoriteRooms).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteBusinessSchema = createInsertSchema(favoriteBusinesses).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteEventSchema = createInsertSchema(favoriteEvents).omit({
  id: true,
  createdAt: true,
});

export const insertEventAttendeeSchema = createInsertSchema(eventAttendees).omit({
  id: true,
  registeredAt: true,
});

// User insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const signupSchema = insertUserSchema.extend({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Visited items tracking
export const visitedItems = pgTable("visited_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  itemType: text("item_type").notNull(), // 'room', 'business', 'event', 'location'
  itemId: varchar("item_id").notNull(),
  visitedAt: timestamp("visited_at").defaultNow().notNull(),
});

export const insertVisitedItemSchema = createInsertSchema(visitedItems).omit({
  id: true,
  visitedAt: true,
});

export type VisitedItem = typeof visitedItems.$inferSelect;
export type InsertVisitedItem = z.infer<typeof insertVisitedItemSchema>;

export type UpsertUser = typeof users.$inferInsert;
export type User = Omit<typeof users.$inferSelect, 'password'>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type SignupData = z.infer<typeof signupSchema>;
export type LoginData = z.infer<typeof loginSchema>;

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

export type InsertBusiness = z.infer<typeof insertBusinessSchema>;
export type Business = typeof businesses.$inferSelect;

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;

export type InsertRoomRating = z.infer<typeof insertRoomRatingSchema>;
export type RoomRating = typeof roomRatings.$inferSelect;

export type InsertFavoriteRoom = z.infer<typeof insertFavoriteRoomSchema>;
export type FavoriteRoom = typeof favoriteRooms.$inferSelect;

export type InsertFavoriteBusiness = z.infer<typeof insertFavoriteBusinessSchema>;
export type FavoriteBusiness = typeof favoriteBusinesses.$inferSelect;

export type InsertFavoriteEvent = z.infer<typeof insertFavoriteEventSchema>;
export type FavoriteEvent = typeof favoriteEvents.$inferSelect;

export type InsertEventAttendee = z.infer<typeof insertEventAttendeeSchema>;
export type EventAttendee = typeof eventAttendees.$inferSelect;
