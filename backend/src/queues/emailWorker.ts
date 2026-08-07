import { Worker, Job } from 'bullmq';
import { redisConfig } from '../config/redis';
import { EMAIL_QUEUE_NAME, EmailJobData } from './emailQueue';
import { executeEmailJob } from '../services/dbSchedulerService';

const concurrency = Number(process.env.WORKER_CONCURRENCY) || 5;

export const emailWorker = new Worker<EmailJobData>(
  EMAIL_QUEUE_NAME,
  async (job: Job<EmailJobData>) => {
    const { jobId } = job.data;
    console.log(`[BullMQ Worker] Processing job ${jobId}`);
    await executeEmailJob(jobId);
  },
  {
    connection: redisConfig,
    concurrency,
  }
);

emailWorker.on('completed', (job) => {
  console.log(`[BullMQ Worker] Job ${job.id} completed.`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`[BullMQ Worker] Job ${job?.id} failed with error: ${err.message}`);
});
