import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRouter from './routes/auth.js';
import projectsRouter from './routes/projects.js';
import tasksRouter from './routes/tasks.js';


// Load environmental configuration from server or root directories
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for enabling JSON parsing
app.use(express.json());

// Custom CORS middleware to satisfy client requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    return res.status(200).json({});
  }
  next();
});

// Configure API endpoint mounts
app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/tasks', tasksRouter);

// Service Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    message: 'Express + Prisma Authentication Service is running',
    timestamp: new Date()
  });
});

// Support standard Vite client routing & hot integration
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initServer = async () => {
  if (process.env.NODE_ENV !== 'production') {
    // Development Mode: Inject Vite server as middleware
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('Vite middleware injected into Express server instance (Development)');
    } catch (err) {
      console.error('Unable to initialize Vite middleware:', err);
    }
  } else {
    // Production Mode: Feed the static bundles
    const distPath = path.resolve(__dirname, '../../dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log(`Static assets server enabled pointing to: ${distPath}`);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express Authentication Server active on host 0.0.0.0, port ${PORT}`);
  });
};

initServer().catch((error) => {
  console.error('Bootstrap failure:', error);
});
