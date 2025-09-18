import { db } from "./db";
import { churches, users, events, prayerRequests, announcements, products, chatRooms } from "@shared/schema";
import bcrypt from "bcrypt";

export async function seedDatabase() {
  console.log("Seeding database...");

  try {
    // Check if data already exists
    const existingChurches = await db.select().from(churches);
    if (existingChurches.length > 0) {
      console.log("Database already seeded, skipping...");
      console.log("\nDemo Login Credentials:");
      console.log("========================");
      console.log("Church: Holy Trinity Cathedral");
      console.log("Pastor Michael Johnson - PIN: 1234 (Church Admin)");
      console.log("Sarah Williams - PIN: 5678 (Church Admin)");
      console.log("John Smith - PIN: 9999 (Member)");
      console.log("Mary Thompson - PIN: 7777 (Member)");
      console.log("System Administrator - PIN: 0000 (Super Admin)");
      return;
    }

    // Create Trinidad and Tobago churches
    const [church1, church2] = await db.insert(churches).values([
      {
        name: "Holy Trinity Cathedral",
        address: "Trinity Cathedral, Abercromby Street, Port of Spain, Trinidad and Tobago",
        phone: "(868) 625-2279",
        email: "info@holytrinitypos.org",
        website: "https://holytrinitypos.org",
        description: "Historic Anglican cathedral in the heart of Port of Spain, serving the community since 1816."
      },
      {
        name: "St. Mary's Catholic Church",
        address: "Frederick Street, Port of Spain, Trinidad and Tobago",
        phone: "(868) 622-4395",
        email: "info@stmaryspos.org",
        website: "https://stmaryspos.org",
        description: "Historic Catholic church in downtown Port of Spain, serving the community with devotion and faith."
      }
    ]).returning();

    // Create sample users with demo login credentials
    const [pastor, admin, member1, member2, superAdmin] = await db.insert(users).values([
      {
        fullName: "Pastor Michael Johnson",
        email: "pastor@gracecommunity.org",
        firstName: "Michael",
        lastName: "Johnson",
        role: "churchAdmin" as const,
        churchId: church1.id,
        pin: await bcrypt.hash("1234", 12),
        profileImageUrl: ""
      },
      {
        fullName: "Sarah Williams",
        email: "sarah@gracecommunity.org", 
        firstName: "Sarah",
        lastName: "Williams",
        role: "churchAdmin" as const,
        churchId: church1.id,
        pin: await bcrypt.hash("5678", 12),
        profileImageUrl: ""
      },
      {
        fullName: "John Smith",
        email: "john@example.com",
        firstName: "John", 
        lastName: "Smith",
        role: "member" as const,
        churchId: church1.id,
        pin: await bcrypt.hash("9999", 12),
        profileImageUrl: ""
      },
      {
        fullName: "Mary Thompson",
        email: "mary@example.com",
        firstName: "Mary",
        lastName: "Thompson", 
        role: "member" as const,
        churchId: church1.id,
        pin: await bcrypt.hash("7777", 12),
        profileImageUrl: ""
      },
      {
        fullName: "System Administrator",
        email: "admin@churchmemberapp.com",
        firstName: "System",
        lastName: "Administrator",
        role: "superAdmin" as const,
        churchId: null, // Super admins are not tied to specific churches
        pin: await bcrypt.hash("0000", 12),
        profileImageUrl: ""
      }
    ]).returning();

    // Create sample events
    await db.insert(events).values([
      {
        title: "Sunday Service",
        description: "Join us for worship and fellowship in our weekly Sunday service with communion.",
        date: new Date("2024-12-17"),
        startTime: new Date("2024-12-17T10:00:00"),
        endTime: new Date("2024-12-17T11:30:00"),
        location: "Main Sanctuary",
        category: "service" as const,
        maxAttendees: 200,
        churchId: church1.id,
        createdById: pastor.id
      },
      {
        title: "Christmas Outreach",
        description: "Help distribute gifts and meals to families in need this Christmas season.",
        date: new Date("2024-12-20"),
        startTime: new Date("2024-12-20T09:00:00"),
        endTime: new Date("2024-12-20T15:00:00"),
        location: "Community Center",
        category: "outreach" as const,
        maxAttendees: 50,
        churchId: church1.id,
        createdById: admin.id
      },
      {
        title: "Youth Group Meeting",
        description: "Weekly youth group meeting with games, discussion, and prayer.",
        date: new Date("2024-12-18"),
        startTime: new Date("2024-12-18T19:00:00"),
        endTime: new Date("2024-12-18T20:30:00"),
        location: "Youth Room",
        category: "social" as const,
        maxAttendees: 40,
        churchId: church1.id,
        createdById: admin.id
      }
    ]);

    // Create sample prayer requests
    await db.insert(prayerRequests).values([
      {
        title: "Healing for my mother",
        description: "Please pray for my mother who is recovering from surgery. Pray for quick healing and strength.",
        category: "health" as const,
        isAnonymous: false,
        userId: member2.id,
        churchId: church1.id,
        prayerCount: 24
      },
      {
        title: "Job search guidance",
        description: "I've been searching for work for several months. Praying for God's direction and provision.",
        category: "financial" as const,
        isAnonymous: true,
        userId: member1.id,
        churchId: church1.id,
        prayerCount: 18
      }
    ]);

    // Create sample announcements
    await db.insert(announcements).values([
      {
        title: "Christmas Eve Service Schedule",
        content: "Join us for our special Christmas Eve service at 7:00 PM. Childcare will be provided for children under 5.",
        priority: "high" as const,
        category: "Service",
        authorId: pastor.id,
        churchId: church1.id
      },
      {
        title: "Youth Group Winter Camp",
        content: "Registration is now open for our youth winter camp from Jan 15-18. Early bird pricing ends Dec 20th.",
        priority: "medium" as const,
        category: "Youth",
        authorId: admin.id,
        churchId: church1.id
      }
    ]);

    // Create sample products
    await db.insert(products).values([
      {
        name: "Daily Devotional Book",
        description: "A year-long journey through daily scripture readings and reflections.",
        price: "19.99",
        category: "books" as const,
        inStock: true,
        stockCount: 25,
        churchId: church1.id
      },
      {
        name: "Worship Music CD",
        description: "Collection of our favorite worship songs recorded by our church choir.",
        price: "15.99",
        category: "music" as const,
        inStock: true,
        stockCount: 15,
        churchId: church1.id
      },
      {
        name: "Church Connect T-Shirt", 
        description: "Comfortable cotton t-shirt with our church logo. Available in multiple sizes.",
        price: "24.99",
        category: "apparel" as const,
        inStock: false,
        stockCount: 0,
        churchId: church1.id
      }
    ]);

    // Create chat rooms
    await db.insert(chatRooms).values([
      {
        name: "General Chat",
        description: "Main chat room for church announcements and general discussion",
        churchId: church1.id
      },
      {
        name: "Prayer Requests",
        description: "Share prayer requests and pray for one another",
        churchId: church1.id
      },
      {
        name: "Youth Group",
        description: "Chat room for youth group members",
        churchId: church1.id
      },
      {
        name: "Volunteers",
        description: "Coordination and communication for church volunteers",
        churchId: church1.id
      }
    ]);

    console.log("Database seeded successfully!");
    console.log("\nDemo Login Credentials:");
    console.log("========================");
    console.log("Church: Holy Trinity Cathedral");
    console.log("Pastor Michael Johnson - PIN: 1234 (Church Admin)");
    console.log("Sarah Williams - PIN: 5678 (Church Admin)");
    console.log("John Smith - PIN: 9999 (Member)");
    console.log("Mary Thompson - PIN: 7777 (Member)");
    console.log("System Administrator - PIN: 0000 (Super Admin)");

  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

// Auto-run seeding when this file is imported
seedDatabase().catch((error) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});