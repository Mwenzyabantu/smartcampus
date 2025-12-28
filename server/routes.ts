import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin, isBusinessOwner, isEventOrganizer, canCreateBusiness, canCreateEvent, hashPassword } from "./auth";
import passport from "passport";
import { 
  insertRoomSchema, 
  insertBusinessSchema, 
  insertEventSchema, 
  insertLocationSchema,
  insertRoomRatingSchema,
  insertProductSchema,
  signupSchema,
  loginSchema,
  type User
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 15 * 1024 * 1024 } // Increased to 15MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Ensure uploads directory exists
  if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
  }

  // Upload endpoint
  app.post("/api/upload", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      res.json({ url: `/uploads/${req.file.filename}`, originalName: req.file.originalname });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "Upload failed" });
    }
  });

  // Serve uploads statically
  app.get("/uploads/:filename", (req, res) => {
    const filePath = path.join(process.cwd(), 'uploads', req.params.filename);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('Not found');
    }
  });

  // Auth routes
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const validatedData = signupSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await hashPassword(validatedData.password);
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
        role: validatedData.role === 'business_owner' ? 'business_owner' : 
              validatedData.role === 'event_organizer' ? 'event_organizer' : 'user',
      });

      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to log in after signup" });
        }
        res.status(201).json(user);
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid signup data", errors: error.errors });
      }
      console.error("Error during signup:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post('/api/auth/login', (req, res, next) => {
    try {
      loginSchema.parse(req.body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid login data", errors: error.errors });
      }
    }

    passport.authenticate('local', (err: any, user: User | false, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Authentication error" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid credentials" });
      }
      req.login(user, (loginErr) => {
        if (loginErr) {
          return res.status(500).json({ message: "Login failed" });
        }
        res.json(user);
      });
    })(req, res, next);
  });

  app.post('/api/auth/logout', (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get('/api/auth/user', async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json(req.user);
  });

  app.patch('/api/auth/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const user = await storage.updateUser(userId, req.body);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.delete('/api/auth/account', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const deleted = await storage.deleteUser(userId);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      req.logout((err: any) => {
        if (err) {
          return res.status(500).json({ message: "Failed to logout" });
        }
        res.status(204).send();
      });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Rooms routes
  app.get("/api/rooms", async (req, res) => {
    try {
      const rooms = await storage.getAllRooms();
      res.json(rooms);
    } catch (error) {
      console.error("Error fetching rooms:", error);
      res.status(500).json({ message: "Failed to fetch rooms" });
    }
  });

  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.getRoomById(req.params.id);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error fetching room:", error);
      res.status(500).json({ message: "Failed to fetch room" });
    }
  });

  app.post("/api/rooms", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const validatedData = insertRoomSchema.parse({
        ...req.body,
        userId,
      });
      const room = await storage.createRoom(validatedData);
      res.status(201).json(room);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid room data", errors: error.errors });
      }
      console.error("Error creating room:", error);
      res.status(500).json({ message: "Failed to create room" });
    }
  });

  app.patch("/api/rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingRoom = await storage.getRoomById(req.params.id);
      
      if (!existingRoom) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingRoom.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only update your own rooms" });
      }
      
      delete req.body.userId;
      const validatedData = insertRoomSchema.partial().parse(req.body);
      const room = await storage.updateRoom(req.params.id, validatedData);
      res.json(room);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid room data", errors: error.errors });
      }
      console.error("Error updating room:", error);
      res.status(500).json({ message: "Failed to update room" });
    }
  });

  app.delete("/api/rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingRoom = await storage.getRoomById(req.params.id);
      
      if (!existingRoom) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingRoom.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only delete your own rooms" });
      }
      
      const deleted = await storage.deleteRoom(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting room:", error);
      res.status(500).json({ message: "Failed to delete room" });
    }
  });

  app.patch("/api/rooms/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      if (!["free", "occupied", "unknown"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      const room = await storage.updateRoomStatus(req.params.id, status);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error updating room status:", error);
      res.status(500).json({ message: "Failed to update room status" });
    }
  });

  app.post("/api/rooms/:id/ratings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const ratingSchema = insertRoomRatingSchema.extend({
        quietness: z.number().int().min(1, "Quietness must be at least 1").max(10, "Quietness must be at most 10"),
        groupFriendly: z.number().int().min(1, "Group-friendly must be at least 1").max(10, "Group-friendly must be at most 10"),
        lighting: z.number().int().min(1, "Lighting must be at least 1").max(10, "Lighting must be at most 10"),
      });
      
      const validatedData = ratingSchema.parse({
        ...req.body,
        roomId: req.params.id,
        userId,
      });
      const rating = await storage.addRoomRating(validatedData);
      res.status(201).json(rating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid rating data", errors: error.errors });
      }
      console.error("Error adding room rating:", error);
      res.status(500).json({ message: "Failed to add room rating" });
    }
  });

  app.get("/api/rooms/:id/ratings", async (req, res) => {
    try {
      const ratings = await storage.getRoomRatings(req.params.id);
      res.json(ratings);
    } catch (error) {
      console.error("Error fetching room ratings:", error);
      res.status(500).json({ message: "Failed to fetch room ratings" });
    }
  });

  // Businesses routes
  app.get("/api/businesses", async (req, res) => {
    try {
      const businesses = await storage.getLiveBusinesses();
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  app.get("/api/my-business", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const businesses = await storage.getBusinessesByUserId(userId);
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching user businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  app.get("/api/my-events", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const events = await storage.getEventsByUserId(userId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching user events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.get("/api/businesses/:id", async (req, res) => {
    try {
      const business = await storage.getBusinessById(req.params.id);
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }
      res.json(business);
    } catch (error) {
      console.error("Error fetching business:", error);
      res.status(500).json({ message: "Failed to fetch business" });
    }
  });

  app.post("/api/businesses", isAuthenticated, canCreateBusiness, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const validatedData = insertBusinessSchema.parse({
        ...req.body,
        userId,
        status: 'pending',
      });
      const business = await storage.createBusiness(validatedData);

      // Handle products if provided
      if (req.body.products && Array.isArray(req.body.products)) {
        for (const p of req.body.products) {
          await storage.createProduct({
            ...p,
            businessId: business.id,
            price: p.price ? p.price.toString() : null
          });
        }
      }

      res.status(201).json(business);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid business data", errors: error.errors });
      }
      console.error("Error creating business:", error);
      res.status(500).json({ message: "Failed to create business" });
    }
  });

  app.patch("/api/businesses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingBusiness = await storage.getBusinessById(req.params.id);
      
      if (!existingBusiness) {
        return res.status(404).json({ message: "Business not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingBusiness.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only update your own businesses" });
      }
      
      delete req.body.userId;
      if (dbUser?.role !== 'admin') {
        delete req.body.status;
      }
      const validatedData = insertBusinessSchema.partial().parse(req.body);
      const business = await storage.updateBusiness(req.params.id, validatedData);
      res.json(business);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid business data", errors: error.errors });
      }
      console.error("Error updating business:", error);
      res.status(500).json({ message: "Failed to update business" });
    }
  });

  app.delete("/api/businesses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingBusiness = await storage.getBusinessById(req.params.id);
      
      if (!existingBusiness) {
        return res.status(404).json({ message: "Business not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingBusiness.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only delete your own businesses" });
      }
      
      const deleted = await storage.deleteBusiness(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Business not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting business:", error);
      res.status(500).json({ message: "Failed to delete business" });
    }
  });

  // Events routes
  app.get("/api/events", async (req, res) => {
    try {
      const events = await storage.getLiveEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const event = await storage.getEventById(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ message: "Failed to fetch event" });
    }
  });

  app.post("/api/events", isAuthenticated, canCreateEvent, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const validatedData = insertEventSchema.parse({
        ...req.body,
        userId,
        status: 'pending',
      });
      const event = await storage.createEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid event data", errors: error.errors });
      }
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  app.patch("/api/events/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingEvent = await storage.getEventById(req.params.id);
      
      if (!existingEvent) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingEvent.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only update your own events" });
      }
      
      delete req.body.userId;
      if (dbUser?.role !== 'admin') {
        delete req.body.status;
      }
      const validatedData = insertEventSchema.partial().parse(req.body);
      const event = await storage.updateEvent(req.params.id, validatedData);
      res.json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid event data", errors: error.errors });
      }
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  app.delete("/api/events/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingEvent = await storage.getEventById(req.params.id);
      
      if (!existingEvent) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingEvent.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only delete your own events" });
      }
      
      const deleted = await storage.deleteEvent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Event not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ message: "Failed to delete event" });
    }
  });

  // Admin approval routes for businesses
  app.patch("/api/businesses/:id/approve", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const business = await storage.updateBusiness(req.params.id, { status: 'live' });
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }
      
      // Send approval email
      if (business.userId) {
        const user = await storage.getUser(business.userId);
        if (user) {
          const { sendBusinessApprovedEmail } = await import("./email");
          await sendBusinessApprovedEmail(user, business);
        }
      }
      
      res.json(business);
    } catch (error) {
      console.error("Error approving business:", error);
      res.status(500).json({ message: "Failed to approve business" });
    }
  });

  app.patch("/api/businesses/:id/reject", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const business = await storage.updateBusiness(req.params.id, { status: 'rejected' });
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }
      
      // Send rejection email
      if (business.userId) {
        const user = await storage.getUser(business.userId);
        if (user) {
          const { sendBusinessRejectedEmail } = await import("./email");
          await sendBusinessRejectedEmail(user, business);
        }
      }
      
      res.json(business);
    } catch (error) {
      console.error("Error rejecting business:", error);
      res.status(500).json({ message: "Failed to reject business" });
    }
  });

  app.patch("/api/businesses/:id/ban", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const business = await storage.updateBusiness(req.params.id, { status: 'banned' });
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }
      res.json(business);
    } catch (error) {
      console.error("Error banning business:", error);
      res.status(500).json({ message: "Failed to ban business" });
    }
  });

  // Admin approval routes for events
  app.patch("/api/events/:id/approve", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const event = await storage.updateEvent(req.params.id, { status: 'live' });
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      // Send approval email
      if (event.userId) {
        const user = await storage.getUser(event.userId);
        if (user) {
          const { sendEventApprovedEmail } = await import("./email");
          await sendEventApprovedEmail(user, event);
        }
      }
      
      res.json(event);
    } catch (error) {
      console.error("Error approving event:", error);
      res.status(500).json({ message: "Failed to approve event" });
    }
  });

  app.patch("/api/events/:id/reject", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const event = await storage.updateEvent(req.params.id, { status: 'rejected' });
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      // Send rejection email
      if (event.userId) {
        const user = await storage.getUser(event.userId);
        if (user) {
          const { sendEventRejectedEmail } = await import("./email");
          await sendEventRejectedEmail(user, event);
        }
      }
      
      res.json(event);
    } catch (error) {
      console.error("Error rejecting event:", error);
      res.status(500).json({ message: "Failed to reject event" });
    }
  });

  app.patch("/api/events/:id/cancel", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const event = await storage.updateEvent(req.params.id, { status: 'cancelled' });
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error cancelling event:", error);
      res.status(500).json({ message: "Failed to cancel event" });
    }
  });

  // Admin queue routes to get pending content
  app.get("/api/admin/pending-businesses", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const businesses = await storage.getPendingBusinesses();
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching pending businesses:", error);
      res.status(500).json({ message: "Failed to fetch pending businesses" });
    }
  });

  app.get("/api/admin/pending-events", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const events = await storage.getPendingEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching pending events:", error);
      res.status(500).json({ message: "Failed to fetch pending events" });
    }
  });

  // Visited Items / History
  app.get("/api/history", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const itemType = req.query.type as string;
    const history = await storage.getVisitedItems((req.user as User).id, itemType);
    res.json(history);
  });

  app.post("/api/history", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { itemType, itemId } = req.body;
    await storage.recordVisit({
      userId: (req.user as User).id,
      itemType,
      itemId
    });
    res.sendStatus(201);
  });

  // Locations routes
  app.get("/api/locations", async (req, res) => {
    try {
      const locations = await storage.getAllLocations();
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  app.get("/api/locations/:id", async (req, res) => {
    try {
      const location = await storage.getLocationById(req.params.id);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (error) {
      console.error("Error fetching location:", error);
      res.status(500).json({ message: "Failed to fetch location" });
    }
  });

  app.post("/api/locations", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const validatedData = insertLocationSchema.parse({
        ...req.body,
        userId,
      });
      const location = await storage.createLocation(validatedData);
      res.status(201).json(location);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid location data", errors: error.errors });
      }
      console.error("Error creating location:", error);
      res.status(500).json({ message: "Failed to create location" });
    }
  });

  app.patch("/api/locations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingLocation = await storage.getLocationById(req.params.id);
      
      if (!existingLocation) {
        return res.status(404).json({ message: "Location not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingLocation.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only update your own locations" });
      }
      
      delete req.body.userId;
      const validatedData = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(req.params.id, validatedData);
      res.json(location);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid location data", errors: error.errors });
      }
      console.error("Error updating location:", error);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  app.delete("/api/locations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const dbUser = await storage.getUser(userId);
      const existingLocation = await storage.getLocationById(req.params.id);
      
      if (!existingLocation) {
        return res.status(404).json({ message: "Location not found" });
      }
      
      if (dbUser?.role !== 'admin' && existingLocation.userId !== userId) {
        return res.status(403).json({ message: "Forbidden: You can only delete your own locations" });
      }
      
      const deleted = await storage.deleteLocation(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ message: "Failed to delete location" });
    }
  });

  // Products routes
  app.get("/api/products", async (req, res) => {
    try {
      const businessId = req.query.businessId as string;
      if (!businessId) {
        return res.status(400).json({ message: "businessId query parameter is required" });
      }
      const products = await storage.getProductsByBusinessId(businessId);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post("/api/products", isAuthenticated, isBusinessOwner, async (req: any, res) => {
    try {
      const validatedData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(validatedData);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", isAuthenticated, async (req: any, res) => {
    try {
      const product = await storage.getProductById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      delete req.body.id;
      delete req.body.businessId;
      delete req.body.createdAt;
      
      const validatedData = req.body;
      const updatedProduct = await storage.updateProduct(req.params.id, validatedData);
      res.json(updatedProduct);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Dashboard stats route
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Favorite Rooms routes
  app.get("/api/favorites/rooms", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const favoriteRooms = await storage.getUserFavoriteRooms(userId);
      res.json(favoriteRooms);
    } catch (error) {
      console.error("Error fetching favorite rooms:", error);
      res.status(500).json({ message: "Failed to fetch favorite rooms" });
    }
  });

  app.post("/api/favorites/rooms/:roomId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { roomId } = req.params;
      await storage.addFavoriteRoom(userId, roomId);
      res.status(201).json({ message: "Room added to favorites" });
    } catch (error) {
      console.error("Error adding favorite room:", error);
      res.status(500).json({ message: "Failed to add favorite room" });
    }
  });

  app.delete("/api/favorites/rooms/:roomId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { roomId } = req.params;
      await storage.removeFavoriteRoom(userId, roomId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing favorite room:", error);
      res.status(500).json({ message: "Failed to remove favorite room" });
    }
  });

  // Favorite Businesses routes
  app.get("/api/favorites/businesses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const favoriteBusinesses = await storage.getUserFavoriteBusinesses(userId);
      res.json(favoriteBusinesses);
    } catch (error) {
      console.error("Error fetching favorite businesses:", error);
      res.status(500).json({ message: "Failed to fetch favorite businesses" });
    }
  });

  app.post("/api/favorites/businesses/:businessId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { businessId } = req.params;
      await storage.addFavoriteBusiness(userId, businessId);
      res.status(201).json({ message: "Business added to favorites" });
    } catch (error) {
      console.error("Error adding favorite business:", error);
      res.status(500).json({ message: "Failed to add favorite business" });
    }
  });

  app.delete("/api/favorites/businesses/:businessId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { businessId } = req.params;
      await storage.removeFavoriteBusiness(userId, businessId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing favorite business:", error);
      res.status(500).json({ message: "Failed to remove favorite business" });
    }
  });

  // Favorite Events routes
  app.get("/api/favorites/events", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const favoriteEvents = await storage.getUserFavoriteEvents(userId);
      res.json(favoriteEvents);
    } catch (error) {
      console.error("Error fetching favorite events:", error);
      res.status(500).json({ message: "Failed to fetch favorite events" });
    }
  });

  app.post("/api/favorites/events/:eventId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { eventId } = req.params;
      await storage.addFavoriteEvent(userId, eventId);
      res.status(201).json({ message: "Event added to favorites" });
    } catch (error) {
      console.error("Error adding favorite event:", error);
      res.status(500).json({ message: "Failed to add favorite event" });
    }
  });

  app.delete("/api/favorites/events/:eventId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { eventId } = req.params;
      await storage.removeFavoriteEvent(userId, eventId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing favorite event:", error);
      res.status(500).json({ message: "Failed to remove favorite event" });
    }
  });

  // Event Registration routes
  app.get("/api/events/:eventId/attendees/count", async (req, res) => {
    try {
      const { eventId } = req.params;
      const count = await storage.getEventAttendeesCount(eventId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching event attendees count:", error);
      res.status(500).json({ message: "Failed to fetch event attendees count" });
    }
  });

  app.get("/api/events/registered", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const registeredEvents = await storage.getUserRegisteredEvents(userId);
      res.json(registeredEvents);
    } catch (error) {
      console.error("Error fetching registered events:", error);
      res.status(500).json({ message: "Failed to fetch registered events" });
    }
  });

  app.post("/api/events/:eventId/register", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { eventId } = req.params;
      await storage.registerForEvent(userId, eventId);
      res.status(201).json({ message: "Successfully registered for event" });
    } catch (error) {
      console.error("Error registering for event:", error);
      res.status(500).json({ message: "Failed to register for event" });
    }
  });

  app.delete("/api/events/:eventId/register", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { eventId } = req.params;
      await storage.unregisterFromEvent(userId, eventId);
      res.status(204).send();
    } catch (error) {
      console.error("Error unregistering from event:", error);
      res.status(500).json({ message: "Failed to unregister from event" });
    }
  });

  app.get("/api/events/:eventId/is-registered", isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as User).id;
      const { eventId } = req.params;
      const isRegistered = await storage.isRegisteredForEvent(userId, eventId);
      res.json({ isRegistered });
    } catch (error) {
      console.error("Error checking event registration:", error);
      res.status(500).json({ message: "Failed to check event registration" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
