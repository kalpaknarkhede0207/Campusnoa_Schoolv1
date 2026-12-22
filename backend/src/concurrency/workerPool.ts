import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { WorkerRequest } from '../workers/cpuWorker';

interface PendingTask {
  req: WorkerRequest;
  resolve: (value: { threadId: number; result: unknown }) => void;
  reject: (reason?: unknown) => void;
  timer: NodeJS.Timeout;
}

interface WorkerSlot {
  worker: Worker;
  busy: boolean;
  currentTaskId: string | null;
}

class WorkerPool {
  private slots: WorkerSlot[] = [];
  private queue: PendingTask[] = [];
  private taskSeq = 0;
  private initialized = false;
  private shuttingDown = false;
  readonly poolSize: number;

  constructor() {
    const cores = typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length;
    this.poolSize = cores >= 6 ? 3 : Math.max(1, cores - 1);
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.shuttingDown = false;
    for (let i = 0; i < this.poolSize; i++) {
      this.spawnWorker();
    }
  }

  private resolveWorkerEntry() {
    const isTs = __filename.endsWith('.ts');
    const entry = path.resolve(__dirname, isTs ? '../workers/cpuWorker.ts' : '../workers/cpuWorker.js');
    return { entry, isTs };
  }

  private spawnWorker() {
    const { entry, isTs } = this.resolveWorkerEntry();
    const worker = new Worker(entry, isTs ? { execArgv: ['--import', 'tsx'] } : undefined);
    const slot: WorkerSlot = { worker, busy: false, currentTaskId: null };

    worker.on('message', (msg: { taskId: string; ok: boolean; threadId: number; result?: unknown; error?: string }) => {
      const pending = this.inFlight.get(msg.taskId);
      this.inFlight.delete(msg.taskId);
      slot.busy = false;
      slot.currentTaskId = null;

      if (pending) {
        clearTimeout(pending.timer);
        if (msg.ok) {
          pending.resolve({ threadId: msg.threadId, result: msg.result });
        } else {
          pending.reject(new Error(msg.error || 'Worker task failed'));
        }
      }
      this.drainQueue();
    });

    worker.on('error', (err) => {
      if (slot.currentTaskId) {
        const pending = this.inFlight.get(slot.currentTaskId);
        this.inFlight.delete(slot.currentTaskId);
        if (pending) {
          clearTimeout(pending.timer);
          pending.reject(err);
        }
      }
      this.replaceSlot(slot);
    });

    worker.on('exit', (code) => {
      if (!this.shuttingDown && code !== 0) {
        this.replaceSlot(slot);
      }
    });

    this.slots.push(slot);
  }

  private replaceSlot(slot: WorkerSlot) {
    this.slots = this.slots.filter((s) => s !== slot);
    if (!this.shuttingDown) {
      this.spawnWorker();
      this.drainQueue();
    }
  }

  private inFlight = new Map<string, PendingTask>();

  run<T = unknown>(type: WorkerRequest['type'], payload: unknown, timeoutMs = 30000): Promise<{ threadId: number; result: T }> {
    if (!this.initialized) {
      this.init();
    }
    if (this.shuttingDown) {
      return Promise.reject(new Error('WorkerPool is shutting down'));
    }

    const taskId = `wt-${++this.taskSeq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.inFlight.delete(taskId);
        this.queue = this.queue.filter((q) => q.req.taskId !== taskId);
        reject(new Error(`Worker task ${type} timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      const pending: PendingTask = {
        req: { taskId, type, payload },
        resolve: resolve as PendingTask['resolve'],
        reject,
        timer,
      };

      this.queue.push(pending);
      this.drainQueue();
    });
  }

  private drainQueue() {
    while (this.queue.length > 0) {
      const idleSlot = this.slots.find((s) => !s.busy);
      if (!idleSlot) break;
      const next = this.queue.shift()!;
      idleSlot.busy = true;
      idleSlot.currentTaskId = next.req.taskId;
      this.inFlight.set(next.req.taskId, next);
      idleSlot.worker.postMessage(next.req);
    }
  }

  stats() {
    const busyCount = this.slots.filter((s) => s.busy).length;
    return {
      poolSize: this.poolSize,
      activeWorkers: busyCount,
      idleWorkers: this.slots.length - busyCount,
      queuedTasks: this.queue.length,
    };
  }

  async shutdown(graceMs = 5000) {
    this.shuttingDown = true;
    const start = Date.now();
    while (this.inFlight.size > 0 && Date.now() - start < graceMs) {
      await new Promise((r) => setTimeout(r, 50));
    }
    for (const q of this.queue) {
      clearTimeout(q.timer);
      q.reject(new Error('WorkerPool shutdown'));
    }
    this.queue = [];
    await Promise.all(this.slots.map((s) => s.worker.terminate()));
    this.slots = [];
    this.initialized = false;
  }
}

export const workerPool = new WorkerPool();
