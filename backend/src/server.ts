import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/database';
import { workerPool } from './concurrency/workerPool';
import { jobQueue } from './concurrency/jobQueue';

const app = createApp();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH'],
  },
});

io.on('connection', (socket) => {
  socket.on('join:school', (schoolId: string) => {
    socket.join(`school:${schoolId}`);
  });

  socket.on('chat:send', (payload: { schoolId: string; message: unknown }) => {
    io.to(`school:${payload.schoolId}`).emit('chat:receive', payload.message);
  });

  socket.on('bus:location', (payload: { schoolId: string; routeId: string; lat: number; lng: number }) => {
    io.to(`school:${payload.schoolId}`).emit('bus:location:update', payload);
  });
});

workerPool.init();
jobQueue.attachSocket(io);
jobQueue.start();

server.listen(env.PORT, () => {
  console.log(
    `Campusnoa School ERP Backend listening on port ${env.PORT} (${env.NODE_ENV}) | Worker threads: ${workerPool.poolSize}`
  );
});

let shuttingDown = false;
async function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}. Draining HTTP, background jobs, worker pool, and database...`);

  server.close(() => {});
  await jobQueue.stop();
  await workerPool.shutdown(5000);
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
