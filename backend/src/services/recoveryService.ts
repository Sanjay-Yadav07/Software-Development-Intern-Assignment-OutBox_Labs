import { db } from '../config/db';
import { isRedisAvailable } from '../config/redis';
import { addEmailJobToQueue, EmailJobData } from '../queues/emailQueue';
import { processDueEmailJobs } from './dbSchedulerService';

/**
 * Runs on backend startup to ensure server restart resilience.
 * Scans DB for any pending/rate-limited email jobs and reconciles them.
 */
export async function runServerRestartRecovery() {
  console.log('[Recovery] Running server restart recovery scan...');

  try {
    const pendingJobs = await db.emailJob.findMany({
      where: {
        status: { in: ['SCHEDULED', 'RATE_LIMITED'] },
      },
      include: {
        campaign: true,
      },
    });

    console.log(`[Recovery] Found ${pendingJobs.length} pending/rate-limited jobs in DB.`);

    if (isRedisAvailable()) {
      let recoveredCount = 0;
      const now = Date.now();

      for (const job of pendingJobs) {
        const scheduledTime = new Date(job.scheduledAt).getTime();
        const delayMs = Math.max(0, scheduledTime - now);

        const jobData: EmailJobData = {
          jobId: job.id,
          campaignId: job.campaignId,
          recipientEmail: job.recipientEmail,
          subject: job.subject,
          body: job.body,
          senderEmail: job.senderEmail,
          scheduledAt: job.scheduledAt.toISOString(),
          delayBetweenEmailsMs: job.campaign?.delayBetweenEmailsMs ?? 2000,
          hourlyLimit: job.campaign?.hourlyLimit ?? 200,
        };

        await addEmailJobToQueue(jobData, delayMs);
        recoveredCount++;
      }

      console.log(`[Recovery] Successfully reconciled ${recoveredCount} jobs with BullMQ queue.`);
    } else {
      console.log('[Recovery] Redis offline. Triggering DB Scheduler Engine for due pending jobs.');
      await processDueEmailJobs();
    }
  } catch (error: any) {
    console.error('[Recovery] Error running server restart recovery:', error.message);
  }
}
