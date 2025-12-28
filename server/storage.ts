import { db } from "./db";
import {
  users, rooms, businesses, events, locations, roomRatings,
  favoriteRooms, favoriteBusinesses, favoriteEvents, eventAttendees,
  visitedItems, products, businessGallery,
  type UpsertUser, type User,
  type InsertRoom, type Room,
  type InsertBusiness, type Business,
  type InsertEvent, type Event,
  type InsertLocation, type Location,
  type InsertRoomRating, type RoomRating,
  type InsertVisitedItem, type VisitedItem,
  type Product, type InsertProduct,
  type BusinessGallery, type InsertBusinessGallery
} from "@shared/schema";
import { eq, and, sql, like, or, desc, asc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | null>;
  getUserByEmail(email: string): Promise<any | null>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User | null>;
  deleteUser(id: string): Promise<boolean>;

  // Rooms
  getAllRooms(): Promise<Room[]>;
  getRoomById(id: string): Promise<Room | null>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: string, data: Partial<InsertRoom>): Promise<Room | null>;
  deleteRoom(id: string): Promise<boolean>;
  updateRoomStatus(id: string, status: "free" | "occupied" | "unknown"): Promise<Room | null>;
  getRoomsByBuilding(building: string): Promise<Room[]>;
  searchRooms(query: string): Promise<Room[]>;

  // Businesses
  getAllBusinesses(): Promise<Business[]>;
  getLiveBusinesses(): Promise<Business[]>;
  getBusinessById(id: string): Promise<Business | null>;
  getBusinessByUserId(userId: string): Promise<Business | null>;
  getBusinessesByUserId(userId: string): Promise<Business[]>;
  createBusiness(business: InsertBusiness): Promise<Business>;
  updateBusiness(id: string, data: Partial<InsertBusiness>): Promise<Business | null>;
  deleteBusiness(id: string): Promise<boolean>;
  searchBusinesses(query: string): Promise<Business[]>;
  getBusinessesByCategory(category: string): Promise<Business[]>;
  getPendingBusinesses(): Promise<Business[]>;

  // Events
  getAllEvents(): Promise<Event[]>;
  getLiveEvents(): Promise<Event[]>;
  getEventById(id: string): Promise<Event | null>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, data: Partial<InsertEvent>): Promise<Event | null>;
  deleteEvent(id: string): Promise<boolean>;
  searchEvents(query: string): Promise<Event[]>;
  getPendingEvents(): Promise<Event[]>;
  getEventsByUserId(userId: string): Promise<Event[]>;

  // Locations
  getAllLocations(): Promise<Location[]>;
  getLocationById(id: string): Promise<Location | null>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, data: Partial<InsertLocation>): Promise<Location | null>;
  deleteLocation(id: string): Promise<boolean>;
  getLocationsByType(type: "building" | "room" | "business"): Promise<Location[]>;

  // Room Ratings
  getRoomRatings(roomId: string): Promise<RoomRating[]>;
  addRoomRating(rating: InsertRoomRating): Promise<RoomRating>;
  updateRoomAverages(roomId: string): Promise<void>;

  // Dashboard
  getDashboardStats(): Promise<{
    availableRooms: number;
    totalBusinesses: number;
    upcomingEvents: number;
  }>;

  // Favorite Rooms
  getUserFavoriteRooms(userId: string): Promise<Room[]>;
  addFavoriteRoom(userId: string, roomId: string): Promise<void>;
  removeFavoriteRoom(userId: string, roomId: string): Promise<void>;
  isFavoriteRoom(userId: string, roomId: string): Promise<boolean>;

  // Favorite Businesses
  getUserFavoriteBusinesses(userId: string): Promise<Business[]>;
  addFavoriteBusiness(userId: string, businessId: string): Promise<void>;
  removeFavoriteBusiness(userId: string, businessId: string): Promise<void>;
  isFavoriteBusiness(userId: string, businessId: string): Promise<boolean>;

  // Favorite Events
  getUserFavoriteEvents(userId: string): Promise<Event[]>;
  addFavoriteEvent(userId: string, eventId: string): Promise<void>;
  removeFavoriteEvent(userId: string, eventId: string): Promise<void>;
  isFavoriteEvent(userId: string, eventId: string): Promise<boolean>;

  // Event Registration
  getUserRegisteredEvents(userId: string): Promise<Event[]>;
  registerForEvent(userId: string, eventId: string): Promise<void>;
  unregisterFromEvent(userId: string, eventId: string): Promise<void>;
  isRegisteredForEvent(userId: string, eventId: string): Promise<boolean>;
  getEventAttendeesCount(eventId: string): Promise<number>;

  // Products
  getProductsByBusinessId(businessId: string): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | null>;
  deleteProduct(id: string): Promise<void>;

  // Gallery
  getGalleryByBusinessId(businessId: string): Promise<BusinessGallery[]>;
  addToGallery(item: InsertBusinessGallery): Promise<BusinessGallery>;

  // Visited Items
  getVisitedItems(userId: string, itemType?: string): Promise<VisitedItem[]>;
  recordVisit(visit: InsertVisitedItem): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!result[0]) return null;
    const { password: _, ...userWithoutPassword } = result[0];
    return userWithoutPassword as User;
  }

  async getUserByEmail(email: string): Promise<any | null> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0] || null;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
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
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async updateUser(id: string, data: Partial<UpsertUser>): Promise<User | null> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    if (!user) return null;
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  // Rooms
  async getAllRooms(): Promise<Room[]> {
    return await db.select().from(rooms).orderBy(asc(rooms.building), asc(rooms.roomNumber));
  }

  async getRoomById(id: string): Promise<Room | null> {
    const result = await db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
    return result[0] || null;
  }

  async createRoom(room: InsertRoom): Promise<Room> {
    const result = await db.insert(rooms).values(room).returning();
    return result[0];
  }

  async updateRoom(id: string, data: Partial<InsertRoom>): Promise<Room | null> {
    const result = await db.update(rooms).set(data).where(eq(rooms.id, id)).returning();
    return result[0] || null;
  }

  async deleteRoom(id: string): Promise<boolean> {
    const result = await db.delete(rooms).where(eq(rooms.id, id)).returning();
    return result.length > 0;
  }

  async updateRoomStatus(id: string, status: "free" | "occupied" | "unknown"): Promise<Room | null> {
    const result = await db.update(rooms).set({ status }).where(eq(rooms.id, id)).returning();
    return result[0] || null;
  }

  async getRoomsByBuilding(building: string): Promise<Room[]> {
    return await db.select().from(rooms).where(eq(rooms.building, building));
  }

  async searchRooms(query: string): Promise<Room[]> {
    const searchPattern = `%${query}%`;
    return await db.select().from(rooms).where(
      or(
        like(rooms.roomNumber, searchPattern),
        like(rooms.building, searchPattern)
      )
    );
  }

  // Businesses
  async getAllBusinesses(): Promise<Business[]> {
    return await db.select().from(businesses).where(eq(businesses.status, 'live')).orderBy(asc(businesses.name));
  }

  async getLiveBusinesses(): Promise<Business[]> {
    const allLive = await db.select().from(businesses).where(eq(businesses.status, 'live')).orderBy(asc(businesses.name));
    return allLive.map(b => this.applyStatusLogic(b));
  }

  private applyStatusLogic(business: Business): Business {
    const now = new Date();
    
    // Check for manual override
    if (business.manualStatus !== null && business.manualStatusExpiry) {
      if (now < new Date(business.manualStatusExpiry)) {
        return { ...business, isOpen: business.manualStatus };
      }
    }

    // Default to hours logic (already handled by isOpen in DB for now, 
    // but in a real app we'd calculate from hours field)
    return business;
  }

  async getBusinessById(id: string): Promise<Business | null> {
    const result = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return result[0] ? this.applyStatusLogic(result[0] as Business) : null;
  }

  async getBusinessByUserId(userId: string): Promise<Business | null> {
    const result = await db.select().from(businesses).where(eq(businesses.userId, userId)).limit(1);
    return result[0] ? this.applyStatusLogic(result[0] as Business) : null;
  }

  async getBusinessesByUserId(userId: string): Promise<Business[]> {
    const results = await db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(asc(businesses.name));
    return results.map(b => this.applyStatusLogic(b as Business));
  }

  async createBusiness(business: InsertBusiness): Promise<Business> {
    const result = await db.insert(businesses).values(business).returning();
    return result[0];
  }

  async updateBusiness(id: string, data: Partial<InsertBusiness>): Promise<Business | null> {
    const result = await db.update(businesses).set(data).where(eq(businesses.id, id)).returning();
    return result[0] || null;
  }

  async deleteBusiness(id: string): Promise<boolean> {
    const result = await db.delete(businesses).where(eq(businesses.id, id)).returning();
    return result.length > 0;
  }

  async searchBusinesses(query: string): Promise<Business[]> {
    const searchPattern = `%${query}%`;
    return await db.select().from(businesses).where(
      and(
        eq(businesses.status, 'live'),
        or(
          like(businesses.name, searchPattern),
          like(businesses.category, searchPattern),
          like(businesses.description, searchPattern)
        )
      )
    );
  }

  async getBusinessesByCategory(category: string): Promise<Business[]> {
    return await db.select().from(businesses).where(
      and(
        eq(businesses.status, 'live'),
        eq(businesses.category, category)
      )
    );
  }

  async getPendingBusinesses(): Promise<Business[]> {
    return await db.select().from(businesses).where(eq(businesses.status, 'pending')).orderBy(asc(businesses.createdAt));
  }

  // Events
  async getAllEvents(): Promise<Event[]> {
    return await db.select().from(events).where(eq(events.status, 'live')).orderBy(desc(events.date));
  }

  async getLiveEvents(): Promise<Event[]> {
    return await db.select().from(events).where(eq(events.status, 'live')).orderBy(desc(events.date));
  }

  async getEventById(id: string): Promise<Event | null> {
    const result = await db.select().from(events).where(eq(events.id, id)).limit(1);
    return result[0] || null;
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const result = await db.insert(events).values(event).returning();
    return result[0];
  }

  async updateEvent(id: string, data: Partial<InsertEvent>): Promise<Event | null> {
    const result = await db.update(events).set(data).where(eq(events.id, id)).returning();
    return result[0] || null;
  }

  async deleteEvent(id: string): Promise<boolean> {
    const result = await db.delete(events).where(eq(events.id, id)).returning();
    return result.length > 0;
  }

  async searchEvents(query: string): Promise<Event[]> {
    const searchPattern = `%${query}%`;
    return await db.select().from(events).where(
      and(
        eq(events.status, 'live'),
        or(
          like(events.title, searchPattern),
          like(events.organizer, searchPattern),
          like(events.category, searchPattern)
        )
      )
    );
  }

  async getPendingEvents(): Promise<Event[]> {
    return await db.select().from(events).where(eq(events.status, 'pending')).orderBy(asc(events.createdAt));
  }

  async getEventsByUserId(userId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(eq(events.userId, userId))
      .orderBy(events.createdAt);
  }

  // Locations
  async getAllLocations(): Promise<Location[]> {
    return await db.select().from(locations).orderBy(asc(locations.name));
  }

  async getLocationById(id: string): Promise<Location | null> {
    const result = await db.select().from(locations).where(eq(locations.id, id)).limit(1);
    return result[0] || null;
  }

  async createLocation(location: InsertLocation): Promise<Location> {
    const result = await db.insert(locations).values(location).returning();
    return result[0];
  }

  async updateLocation(id: string, data: Partial<InsertLocation>): Promise<Location | null> {
    const result = await db.update(locations).set(data).where(eq(locations.id, id)).returning();
    return result[0] || null;
  }

  async deleteLocation(id: string): Promise<boolean> {
    const result = await db.delete(locations).where(eq(locations.id, id)).returning();
    return result.length > 0;
  }

  async getLocationsByType(type: "building" | "room" | "business"): Promise<Location[]> {
    return await db.select().from(locations).where(eq(locations.type, type));
  }

  // Room Ratings
  async getRoomRatings(roomId: string): Promise<RoomRating[]> {
    return await db.select().from(roomRatings).where(eq(roomRatings.roomId, roomId));
  }

  async addRoomRating(rating: InsertRoomRating): Promise<RoomRating> {
    const result = await db.insert(roomRatings).values(rating).returning();
    await this.updateRoomAverages(rating.roomId);
    return result[0];
  }

  async updateRoomAverages(roomId: string): Promise<void> {
    const ratings = await this.getRoomRatings(roomId);
    if (ratings.length === 0) return;

    const avgQuietness = Math.round(
      ratings.reduce((sum, r) => sum + r.quietness, 0) / ratings.length
    );
    const avgGroupFriendly = Math.round(
      ratings.reduce((sum, r) => sum + r.groupFriendly, 0) / ratings.length
    );
    const avgLighting = Math.round(
      ratings.reduce((sum, r) => sum + r.lighting, 0) / ratings.length
    );

    await db.update(rooms).set({
      quietness: avgQuietness,
      groupFriendly: avgGroupFriendly,
      lighting: avgLighting
    }).where(eq(rooms.id, roomId));
  }

  // Dashboard
  async getDashboardStats(): Promise<{
    availableRooms: number;
    totalBusinesses: number;
    upcomingEvents: number;
  }> {
    const [availableRoomsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(rooms)
      .where(eq(rooms.status, 'free'));

    const [totalBusinessesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(businesses)
      .where(eq(businesses.status, 'live'));

    const [upcomingEventsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(events)
      .where(eq(events.status, 'live'));

    return {
      availableRooms: Number(availableRoomsResult?.count || 0),
      totalBusinesses: Number(totalBusinessesResult?.count || 0),
      upcomingEvents: Number(upcomingEventsResult?.count || 0)
    };
  }

  // Favorite Rooms
  async getUserFavoriteRooms(userId: string): Promise<Room[]> {
    const results = await db
      .select({
        id: rooms.id,
        roomNumber: rooms.roomNumber,
        building: rooms.building,
        status: rooms.status,
        distance: rooms.distance,
        quietness: rooms.quietness,
        groupFriendly: rooms.groupFriendly,
        lighting: rooms.lighting,
        userId: rooms.userId,
        createdAt: rooms.createdAt,
      })
      .from(favoriteRooms)
      .innerJoin(rooms, eq(favoriteRooms.roomId, rooms.id))
      .where(eq(favoriteRooms.userId, userId));
    return results;
  }

  async addFavoriteRoom(userId: string, roomId: string): Promise<void> {
    await db.insert(favoriteRooms).values({ userId, roomId }).onConflictDoNothing();
  }

  async removeFavoriteRoom(userId: string, roomId: string): Promise<void> {
    await db.delete(favoriteRooms).where(
      and(eq(favoriteRooms.userId, userId), eq(favoriteRooms.roomId, roomId))
    );
  }

  async isFavoriteRoom(userId: string, roomId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(favoriteRooms)
      .where(and(eq(favoriteRooms.userId, userId), eq(favoriteRooms.roomId, roomId)))
      .limit(1);
    return result.length > 0;
  }

  // Favorite Businesses
  async getUserFavoriteBusinesses(userId: string): Promise<Business[]> {
    const results = await db
      .select()
      .from(favoriteBusinesses)
      .innerJoin(businesses, eq(favoriteBusinesses.businessId, businesses.id))
      .where(eq(favoriteBusinesses.userId, userId));
    return results.map((r) => r.businesses as Business);
  }

  async addFavoriteBusiness(userId: string, businessId: string): Promise<void> {
    await db.insert(favoriteBusinesses).values({ userId, businessId }).onConflictDoNothing();
  }

  async removeFavoriteBusiness(userId: string, businessId: string): Promise<void> {
    await db.delete(favoriteBusinesses).where(
      and(eq(favoriteBusinesses.userId, userId), eq(favoriteBusinesses.businessId, businessId))
    );
  }

  async isFavoriteBusiness(userId: string, businessId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(favoriteBusinesses)
      .where(and(eq(favoriteBusinesses.userId, userId), eq(favoriteBusinesses.businessId, businessId)))
      .limit(1);
    return result.length > 0;
  }

  // Favorite Events
  async getUserFavoriteEvents(userId: string): Promise<Event[]> {
    const results = await db
      .select({
        id: events.id,
        title: events.title,
        organizer: events.organizer,
        date: events.date,
        time: events.time,
        location: events.location,
        attendees: events.attendees,
        category: events.category,
        image: events.image,
        status: events.status,
        userId: events.userId,
        createdAt: events.createdAt,
      })
      .from(favoriteEvents)
      .innerJoin(events, eq(favoriteEvents.eventId, events.id))
      .where(eq(favoriteEvents.userId, userId));
    return results;
  }

  async addFavoriteEvent(userId: string, eventId: string): Promise<void> {
    await db.insert(favoriteEvents).values({ userId, eventId }).onConflictDoNothing();
  }

  async removeFavoriteEvent(userId: string, eventId: string): Promise<void> {
    await db.delete(favoriteEvents).where(
      and(eq(favoriteEvents.userId, userId), eq(favoriteEvents.eventId, eventId))
    );
  }

  async isFavoriteEvent(userId: string, eventId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(favoriteEvents)
      .where(and(eq(favoriteEvents.userId, userId), eq(favoriteEvents.eventId, eventId)))
      .limit(1);
    return result.length > 0;
  }

  // Event Registration
  async getUserRegisteredEvents(userId: string): Promise<Event[]> {
    const results = await db
      .select({
        id: events.id,
        title: events.title,
        organizer: events.organizer,
        date: events.date,
        time: events.time,
        location: events.location,
        attendees: events.attendees,
        category: events.category,
        image: events.image,
        status: events.status,
        userId: events.userId,
        createdAt: events.createdAt,
      })
      .from(eventAttendees)
      .innerJoin(events, eq(eventAttendees.eventId, events.id))
      .where(eq(eventAttendees.userId, userId));
    return results;
  }

  async registerForEvent(userId: string, eventId: string): Promise<void> {
    await db.insert(eventAttendees).values({ userId, eventId }).onConflictDoNothing();
  }

  async unregisterFromEvent(userId: string, eventId: string): Promise<void> {
    await db.delete(eventAttendees).where(
      and(eq(eventAttendees.userId, userId), eq(eventAttendees.eventId, eventId))
    );
  }

  async isRegisteredForEvent(userId: string, eventId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(eventAttendees)
      .where(and(eq(eventAttendees.userId, userId), eq(eventAttendees.eventId, eventId)))
      .limit(1);
    return result.length > 0;
  }

  async getEventAttendeesCount(eventId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(eventAttendees)
      .where(eq(eventAttendees.eventId, eventId));
    return Number(result?.count || 0);
  }

  // Products
  async getProductsByBusinessId(businessId: string): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.businessId, businessId));
  }

  async getProductById(id: string): Promise<Product | null> {
    const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return result[0] || null;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [result] = await db.insert(products).values(product as any).returning();
    return result;
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | null> {
    const [result] = await db.update(products).set(data as any).where(eq(products.id, id)).returning();
    return result || null;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Gallery
  async getGalleryByBusinessId(businessId: string): Promise<BusinessGallery[]> {
    return await db.select().from(businessGallery).where(eq(businessGallery.businessId, businessId));
  }

  async addToGallery(item: InsertBusinessGallery): Promise<BusinessGallery> {
    const [result] = await db.insert(businessGallery).values(item).returning();
    return result;
  }

  async updateBusinessStatus(id: string, status: string): Promise<void> {
    await db.update(businesses)
      .set({ status: status as any })
      .where(eq(businesses.id, id));
  }

  async updateEventStatus(id: string, status: string): Promise<void> {
    await db.update(events)
      .set({ status: status as any })
      .where(eq(events.id, id));
  }

  // Visited Items
  async getVisitedItems(userId: string, itemType?: string): Promise<VisitedItem[]> {
    let query = db.select().from(visitedItems).where(eq(visitedItems.userId, userId));
    if (itemType) {
      query = db.select().from(visitedItems).where(and(eq(visitedItems.userId, userId), eq(visitedItems.itemType, itemType)));
    }
    return await query.orderBy(desc(visitedItems.visitedAt));
  }

  async recordVisit(visit: InsertVisitedItem): Promise<void> {
    await db.insert(visitedItems).values(visit);
  }
}

export const storage = new DatabaseStorage();
