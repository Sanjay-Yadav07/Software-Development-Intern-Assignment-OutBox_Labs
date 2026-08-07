import { db } from '../config/db';
import { addEmailJobToQueue } from '../queues/emailQueue';

async function runTestScheduler() {
  console.log('--- Testing ReachInbox Email Scheduler Core Logic ---');

  // Create test user
  const user = await db.user.upsert({
    where: { email: 'test.intern@reachinbox.ai' },
    update: {},
    create: {
      email: 'test.intern@reachinbox.ai',
      name: 'ReachInbox Test Intern',
    },
  });

  console.log(`Test user initialized: ${user.email} (${user.id})`);

  // Create test campaign with 15 leads, delay of 1000ms, and hourly limit of 5
  const campaign = await db.campaign.create({
    data: {
      userId: user.id,
      subject: 'Welcome to ReachInbox High-Scale Outreach!',
      body: 'Hi {{name}}, welcome to our AI-driven outreach platform!',
      startTime: new Date(),
      delayBetweenEmailsMs: 1000,
      hourlyLimit: 5, // Low limit to test rate limiting
      totalLeads: 15,
      status: 'ACTIVE',
    },
  });

  console.log(`Campaign created: ${campaign.id} with hourly limit = 5`);

  const recipients = Array.from({ length: 15 }, (_, i) => `lead_${i + 1}@example.org`);

  for (let i = 0; i < recipients.length; i++) {
    const email = recipients[i];
    const idempotencyKey = `test_job_${campaign.id}_${i}`;

    const emailJob = await db.emailJob.create({
      data: {
        campaignId: campaign.id,
        recipientEmail: email,
        subject: campaign.subject,
        body: campaign.body,
        scheduledAt: new Date(),
        status: 'SCHEDULED',
        idempotencyKey,
      },
    });

    await addEmailJobToQueue(
      {
        jobId: emailJob.id,
        campaignId: campaign.id,
        recipientEmail: email,
        subject: campaign.subject,
        body: campaign.body,
        senderEmail: 'test.sender@reachinbox.ethereal.email',
        scheduledAt: new Date().toISOString(),
        delayBetweenEmailsMs: 1000,
        hourlyLimit: 5,
      },
      i * 1000
    );

    console.log(`Scheduled test job ${i + 1}/15 for ${email}`);
  }

  console.log('All 15 test jobs enqueued successfully.');
  console.log('Worker will process 5 immediately and throttle remaining 10 to next hour window.');
  process.exit(0);
}

runTestScheduler().catch((e) => {
  console.error('Test scheduler failed:', e);
  process.exit(1);
});
