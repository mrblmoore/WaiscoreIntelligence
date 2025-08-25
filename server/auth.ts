import express, { Request, Response } from "express";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { users } from "@shared/schema";
import { db } from "./db";
import { nanoid } from "nanoid";

declare module "express-session" {
  interface SessionData {
    userId?: string | number;
    isGuest?: boolean;
  }
}

export const authRouter = express.Router();

// Register new user
authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await db.select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser.length > 0) {
      return res.status(400).json({ error: "User already exists with this email" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await db.insert(users).values({
      username,
      email,
      password: hashedPassword,
      isGuest: false,
    }).returning();

    // Set session
    req.session.userId = newUser[0].id;
    req.session.isGuest = false;

    res.json({
      id: newUser[0].id,
      username: newUser[0].username,
      email: newUser[0].email,
      isGuest: false,
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Failed to create account" });
  }
});

// Login user
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await db.select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (user.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Check password
    const validPassword = await bcrypt.compare(password, user[0].password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Check 30-day testing limit
    if (user[0].lastTestDate) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      if (user[0].lastTestDate > thirtyDaysAgo) {
        const nextTestDate = new Date(user[0].lastTestDate);
        nextTestDate.setDate(nextTestDate.getDate() + 30);
        
        return res.status(429).json({ 
          error: `You can retake the assessment on ${nextTestDate.toLocaleDateString()}`,
          nextTestDate: nextTestDate.toISOString()
        });
      }
    }

    // Set session
    req.session.userId = user[0].id;
    req.session.isGuest = false;

    res.json({
      id: user[0].id,
      username: user[0].username,
      email: user[0].email,
      isGuest: false,
      lastTestDate: user[0].lastTestDate,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Failed to login" });
  }
});

// Guest access
authRouter.post("/guest", async (req: Request, res: Response) => {
  try {
    // Create guest user with temporary ID
    const guestId = `guest_${nanoid(10)}`;
    
    req.session.userId = guestId;
    req.session.isGuest = true;

    res.json({
      id: guestId,
      username: "Guest User",
      email: null,
      isGuest: true,
    });
  } catch (error) {
    console.error("Guest access error:", error);
    res.status(500).json({ error: "Failed to create guest session" });
  }
});

// Logout
authRouter.post("/logout", (req: Request, res: Response) => {
  req.session.destroy((err: any) => {
    if (err) {
      return res.status(500).json({ error: "Failed to logout" });
    }
    res.json({ message: "Logged out successfully" });
  });
});

// Get current user
authRouter.get("/me", async (req: Request, res: Response) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    if (req.session.isGuest) {
      return res.json({
        id: req.session.userId,
        username: "Guest User",
        email: null,
        isGuest: true,
      });
    }

    // Get user from database
    const userId = typeof req.session.userId === 'string' ? parseInt(req.session.userId) : req.session.userId;
    const user = await db.select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (user.length === 0) {
      return res.status(401).json({ error: "User not found" });
    }

    res.json({
      id: user[0].id,
      username: user[0].username,
      email: user[0].email,
      isGuest: false,
      lastTestDate: user[0].lastTestDate,
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user info" });
  }
});