import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middlewares/authMiddleware';
import { addEmailJobToQueue } from '../queues/emailQueue';
import { redisConnection, isRedisAvailable } from '../config/redis';
import { processDueEmailJobs } from '../services/dbSchedulerService';

export async function scheduleEmails(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const {
      subject,
      body,
      recipientEmails,
      startTime,
      delayBetweenEmailsMs = 2000,
      hourlyLimit = 200,
      senderEmail = 'dispatch@reachinbox.ethereal.email',
    } = req.body;

    if (!subject || !body || !Array.isArray(recipientEmails) || recipientEmails.length === 0) {
      return res.status(400).json({ error: 'Subject, body, and array of recipient emails are required.' });
    }

    const parsedStartTime = startTime ? new Date(startTime) : new Date();
    const baseStartTimeMs = parsedStartTime.getTime();
    const delayMs = Math.max(0, Number(delayBetweenEmailsMs));
    const rateLimit = Math.max(1, Number(hourlyLimit));

    // 1. Create Campaign Record in DB
    const campaign = await db.campaign.create({
      data: {
        userId,
        subject,
        body,
        startTime: parsedStartTime,
        delayBetweenEmailsMs: delayMs,
        hourlyLimit: rateLimit,
        totalLeads: recipientEmails.length,
        status: 'ACTIVE',
      },
    });

    // 2. Create EmailJob records & Enqueue into BullMQ / DB Scheduler
    const createdJobs = [];
    const now = Date.now();

    for (let i = 0; i < recipientEmails.length; i++) {
      const recipient = recipientEmails[i].trim();
      if (!recipient) continue;

      const scheduledTimeMs = baseStartTimeMs + i * delayMs;
      const scheduledAtDate = new Date(scheduledTimeMs);
      const initialDelay = Math.max(0, scheduledTimeMs - now);

      const idempotencyKey = `job_${campaign.id}_${i}_${recipient.replace(/[^a-zA-Z0-9]/g, '_')}`;

      // Create EmailJob record in database
      const emailJob = await db.emailJob.create({
        data: {
          campaignId: campaign.id,
          recipientEmail: recipient,
          subject,
          body,
          senderEmail,
          scheduledAt: scheduledAtDate,
          status: 'SCHEDULED',
          idempotencyKey,
        },
      });

      if (isRedisAvailable()) {
        try {
          await addEmailJobToQueue(
            {
              jobId: emailJob.id,
              campaignId: campaign.id,
              recipientEmail: recipient,
              subject,
              body,
              senderEmail,
              scheduledAt: scheduledAtDate.toISOString(),
              delayBetweenEmailsMs: delayMs,
              hourlyLimit: rateLimit,
            },
            initialDelay
          );
        } catch (queueErr) {
          console.warn('[Queue] Could not add job to Redis BullMQ. DB Scheduler will handle dispatch.');
        }
      }

      createdJobs.push(emailJob);
    }

    // Trigger immediate DB scheduler check for due jobs
    processDueEmailJobs().catch(() => {});

    return res.status(201).json({
      message: `Successfully scheduled ${createdJobs.length} email job(s).`,
      campaignId: campaign.id,
      scheduledCount: createdJobs.length,
    });
  } catch (error: any) {
    console.error('[Controller] Schedule emails error:', error);
    return res.status(500).json({ error: error.message || 'Failed to schedule emails' });
  }
}

export async function getScheduledEmails(req: AuthRequest, res: Response) {
  try {
    const { search, page = 1, limit = 50 } = req.query;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const whereCondition: any = {
      status: { in: ['SCHEDULED', 'RATE_LIMITED'] },
    };

    if (search && typeof search === 'string') {
      whereCondition.OR = [
        { recipientEmail: { contains: search } },
        { subject: { contains: search } },
      ];
    }

    const [emails, totalCount] = await Promise.all([
      db.emailJob.findMany({
        where: whereCondition,
        orderBy: { scheduledAt: 'asc' },
        skip,
        take: limitNum,
        include: {
          campaign: {
            select: { subject: true, delayBetweenEmailsMs: true, hourlyLimit: true },
          },
        },
      }),
      db.emailJob.count({ where: whereCondition }),
    ]);

    return res.json({
      data: emails,
      pagination: {
        total: totalCount,
        page: pageNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getSentEmails(req: AuthRequest, res: Response) {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const whereCondition: any = {
      status: status && typeof status === 'string' ? status : { in: ['SENT', 'FAILED'] },
    };

    if (search && typeof search === 'string') {
      whereCondition.OR = [
        { recipientEmail: { contains: search } },
        { subject: { contains: search } },
      ];
    }

    const [emails, totalCount] = await Promise.all([
      db.emailJob.findMany({
        where: whereCondition,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limitNum,
        include: {
          campaign: {
            select: { subject: true },
          },
        },
      }),
      db.emailJob.count({ where: whereCondition }),
    ]);

    return res.json({
      data: emails,
      pagination: {
        total: totalCount,
        page: pageNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getStats(req: AuthRequest, res: Response) {
  try {
    const [scheduledCount, rateLimitedCount, sentCount, failedCount, totalCampaigns] = await Promise.all([
      db.emailJob.count({ where: { status: 'SCHEDULED' } }),
      db.emailJob.count({ where: { status: 'RATE_LIMITED' } }),
      db.emailJob.count({ where: { status: 'SENT' } }),
      db.emailJob.count({ where: { status: 'FAILED' } }),
      db.campaign.count(),
    ]);

    let redisHealthy = isRedisAvailable();
    let waitingJobsCount = 0;
    let delayedJobsCount = 0;

    return res.json({
      stats: {
        scheduled: scheduledCount,
        rateLimited: rateLimitedCount,
        sent: sentCount,
        failed: failedCount,
        totalCampaigns,
      },
      queue: {
        redisHealthy,
        waitingJobs: waitingJobsCount,
        delayedJobs: delayedJobsCount,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}
