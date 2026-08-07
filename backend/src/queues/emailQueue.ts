import { Queue } from 'bullmq';
import { redisConfig } from '../config/redis';

export interface EmailJobData {
  jobId: string; // Matches DB EmailJob.id
  campaignId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  senderEmail: string;
  scheduledAt: string; // ISO string timestamp
  delayBetweenEmailsMs: number;
  hourlyLimit: number;
}

export const EMAIL_QUEUE_NAME = 'reachinbox-email-queue';

export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 86400, // keep completed jobs for 24h for audit
      count: 1000,
    },
    removeOnFail: {
      age: 604800, // keep failed jobs for 7 days
    },
  },
});

/**
 * Enqueues a delayed email job with strict idempotency based on jobId.
 */
export async function addEmailJobToQueue(jobData: EmailJobData, delayMs: number) {
  const targetDelay = Math.max(0, Math.floor(delayMs));

  const job = await emailQueue.add('send-email', jobData, {
    jobId: jobData.jobId, // Idempotency key: BullMQ will not duplicate job with same ID
    delay: targetDelay,
  });

  console.log(`[Queue] Enqueued job ${jobData.jobId} for ${jobData.recipientEmail} with delay ${targetDelay}ms`);
  return job;
}
