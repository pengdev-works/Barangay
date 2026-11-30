import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { allowedOrigins } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth.routes';
import barangayRoutes from './routes/barangay.routes';
import userRoutes from './routes/user.routes';
import residentRoutes from './routes/resident.routes';
import householdRoutes from './routes/household.routes';
import documentTypeRoutes from './routes/documentType.routes';
import requestRoutes from './routes/request.routes';
import complaintRoutes from './routes/complaint.routes';
import blotterRoutes from './routes/blotter.routes';
import announcementRoutes from './routes/announcement.routes';
import notificationRoutes from './routes/notification.routes';
import reportRoutes from './routes/report.routes';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    service: 'La Paz BMIS API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/barangays', barangayRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/residents', residentRoutes);
app.use('/api/v1/households', householdRoutes);
app.use('/api/v1/document-types', documentTypeRoutes);
app.use('/api/v1/requests', requestRoutes);
app.use('/api/v1/complaints', complaintRoutes);
app.use('/api/v1/blotter', blotterRoutes);
app.use('/api/v1/announcements', announcementRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1', reportRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
  });
});

app.use(errorHandler);

export default app;
