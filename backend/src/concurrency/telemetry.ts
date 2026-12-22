import { monitorEventLoopDelay } from 'node:perf_hooks';
import { workerPool } from './workerPool';
import { aiSemaphore } from './semaphore';

const histogram = monitorEventLoopDelay({ resolution: 20 });
histogram.enable();

export function getThreadTelemetry() {
  const mem = process.memoryUsage();
  const toMs = (ns: number) => Number((ns / 1e6).toFixed(2));

  return {
    pid: process.pid,
    uptimeSeconds: Math.round(process.uptime()),
    eventLoopDelayMs: {
      p50: toMs(histogram.percentile(50)),
      p99: toMs(histogram.percentile(99)),
      max: toMs(histogram.max),
    },
    workerPool: workerPool.stats(),
    aiSemaphore: aiSemaphore.stats(),
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
  };
}
