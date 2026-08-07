import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import { getEtherealTransporter } from './config/ethereal';
import { runServerRestartRecovery } from './services/recoveryService';
import { startDbSchedulerEngine } from './services/dbSchedulerService';
import authRoutes from './routes/authRoutes';
import emailRoutes from './routes/emailRoutes';

// Initialize BullMQ Worker listener
import './queues/emailWorker';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/emails', emailRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ReachInbox Email Scheduler', timestamp: new Date() });
});

async function main() {
  await connectDB();
  await getEtherealTransporter();
  await runServerRestartRecovery();
  startDbSchedulerEngine();

  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 ReachInbox Email Scheduler Backend running on port ${PORT}`);
    console.log(`   Health Check: http://localhost:${PORT}/health`);
    console.log(`====================================================`);
  });
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
