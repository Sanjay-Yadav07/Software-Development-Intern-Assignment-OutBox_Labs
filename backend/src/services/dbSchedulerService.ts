import { db } from '../config/db';
import { checkAndIncrementHourlyRateLimit } from './rateLimiter';
import { sendEmailViaEthereal } from '../config/ethereal';

let isProcessing = false;

/**
 * Executes a single scheduled email job.
 */
export async function executeEmailJob(jobId: string): Promise<boolean> {
  const emailJob = await db.emailJob.findUnique({
    where: { id: jobId },
    include: { campaign: true },
  });

  if (!emailJob || emailJob.status === 'SENT') {
    return false;
  }

  const hourlyLimit = emailJob.campaign?.hourlyLimit ?? 200;
  const delayMs = emailJob.campaign?.delayBetweenEmailsMs ?? 2000;

  // 1. Check Rate Limit
  const rateLimit = await checkAndIncrementHourlyRateLimit(emailJob.senderEmail, hourlyLimit);

  if (!rateLimit.allowed) {
    console.warn(`[Scheduler] Rate limit (${hourlyLimit}/hr) reached for ${emailJob.senderEmail}. Rescheduling job ${jobId} to ${rateLimit.nextHourStartTime.toISOString()}`);
    await db.emailJob.update({
      where: { id: jobId },
      data: {
        status: 'RATE_LIMITED',
        scheduledAt: rateLimit.nextHourStartTime,
      },
    });
    return false;
  }

  // 2. Dispatch Email via SMTP / Ethereal
  try {
    const result = await sendEmailViaEthereal({
      from: emailJob.senderEmail,
      to: emailJob.recipientEmail,
      subject: emailJob.subject,
      body: emailJob.body,
    });

    // 3. Mark as SENT in DB
    await db.emailJob.update({
      where: { id: jobId },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        etherealPreviewUrl: result.previewUrl || null,
        messageId: result.messageId,
        errorMessage: null,
      },
    });

    console.log(`[Scheduler] Successfully sent email to ${emailJob.recipientEmail}`);
    return true;
  } catch (error: any) {
    console.error(`[Scheduler] Failed sending email to ${emailJob.recipientEmail}:`, error.message);
    await db.emailJob.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        errorMessage: error.message || 'SMTP dispatch failure',
      },
    });
    return false;
  }
}

/**
 * Scans DB for due email jobs and dispatches them sequentially.
 */
export async function processDueEmailJobs() {
  if (isProcessing) return;
  isProcessing = true;

  try {
    const now = new Date();

    const dueJobs = await db.emailJob.findMany({
      where: {
        status: { in: ['SCHEDULED', 'RATE_LIMITED'] },
        scheduledAt: { lte: now },
      },
      orderBy: { scheduledAt: 'asc' },
      take: 10,
    });

    for (const job of dueJobs) {
      await executeEmailJob(job.id);
    }
  } catch (err: any) {
    console.error('[Scheduler] Error processing due email jobs:', err.message);
  } finally {
    isProcessing = false;
  }
}

/**
 * Starts background scheduler interval (runs every 1 second).
 */
export function startDbSchedulerEngine() {
  console.log('[Scheduler Engine] Persistent DB Scheduler Engine initialized.');
  setInterval(processDueEmailJobs, 1000);
}
