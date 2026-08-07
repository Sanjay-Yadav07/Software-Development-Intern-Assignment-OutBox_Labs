import { PrismaClient } from '@prisma/client';

export const db = new PrismaClient();

export async function connectDB() {
  try {
    await db.$connect();
    console.log('[DB] Database connection established successfully.');
  } catch (error) {
    console.error('[DB] Database connection failed:', error);
    process.exit(1);
  }
}
