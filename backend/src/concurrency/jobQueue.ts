import { Server as SocketIOServer } from 'socket.io';
import { BackgroundJob, Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { workerPool } from './workerPool';
import { aiSemaphore } from './semaphore';

export type JobHandler = (job: BackgroundJob, updateProgress: (pct: number) => Promise<void>) => Promise<unknown>;

class JobQueue {
  private io: SocketIOServer | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private sweepTimer: NodeJS.Timeout | null = null;
  private activeJobs = 0;
  private readonly maxConcurrentJobs = 3;
  private isSweeping = false;
  private stopped = false;

  attachSocket(io: SocketIOServer) {
    this.io = io;
  }

  start() {
    this.stopped = false;
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        void this.tick();
      }, 1500);
    }
    if (!this.sweepTimer) {
      // Run periodic daily risk sweep every 15 minutes with overlap mutex
      this.sweepTimer = setInterval(() => {
        void this.runMorningRiskSweep();
      }, 15 * 60 * 1000);
    }
  }

  async stop() {
    this.stopped = true;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    const start = Date.now();
    while (this.activeJobs > 0 && Date.now() - start < 4000) {
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  async enqueue(params: {
    schoolId?: string;
    type: string;
    payload: Prisma.InputJsonValue;
    priority?: number;
    createdBy?: string;
  }) {
    const job = await prisma.backgroundJob.create({
      data: {
        schoolId: params.schoolId || null,
        type: params.type,
        payload: params.payload,
        priority: params.priority ?? 5,
        createdBy: params.createdBy,
      },
    });
    this.emitJobUpdate(job);
    void this.tick();
    return job;
  }

  private emitJobUpdate(job: BackgroundJob) {
    if (!this.io || !job.schoolId) return;
    this.io.to(`school:${job.schoolId}`).emit('job:update', {
      id: job.id,
      type: job.type,
      status: job.status,
      progressPct: job.progressPct,
      error: job.error,
    });
  }

  private async claimNextJob(): Promise<BackgroundJob | null> {
    const rows = await prisma.$queryRaw<BackgroundJob[]>`
      UPDATE "BackgroundJob"
      SET status = 'RUNNING', "lockedAt" = NOW(), attempts = attempts + 1, "updatedAt" = NOW()
      WHERE id = (
        SELECT id FROM "BackgroundJob"
        WHERE status = 'PENDING' AND "runAt" <= NOW()
        ORDER BY priority ASC, "createdAt" ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      RETURNING *
    `;
    return rows[0] || null;
  }

  private async tick() {
    if (this.stopped) return;
    while (!this.stopped && this.activeJobs < this.maxConcurrentJobs) {
      const job = await this.claimNextJob().catch(() => null);
      if (!job) break;
      this.activeJobs++;
      void this.executeJob(job).finally(() => {
        this.activeJobs--;
      });
    }
  }

  private async executeJob(job: BackgroundJob) {
    const updateProgress = async (pct: number) => {
      const updated = await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { progressPct: Math.min(100, Math.max(0, pct)) },
      });
      this.emitJobUpdate(updated);
    };

    try {
      this.emitJobUpdate(job);
      let result: unknown = {};

      if (job.type === 'TIMETABLE_SOLVE' || job.type === 'PAYROLL_COMPUTE' || job.type === 'CSV_SERIALIZE') {
        const res = await workerPool.run(job.type, job.payload);
        result = res.result;
        if (job.type === 'PAYROLL_COMPUTE' && job.schoolId) {
          const computed = res.result as { records: Array<{ staffId: string; staffName: string; month: string; basicSalary: number; allowances: number; deductions: number; netPay: number }> };
          await prisma.$transaction(
            computed.records.map((r) =>
              prisma.payrollRecord.upsert({
                where: { staffId_month: { staffId: r.staffId, month: r.month } },
                update: {
                  basicSalary: r.basicSalary,
                  allowances: r.allowances,
                  deductions: r.deductions,
                  netPay: r.netPay,
                },
                create: { ...r, schoolId: job.schoolId! },
              })
            )
          );
        }
      } else if (job.type === 'BATCH_NEP_REMARKS' && job.schoolId) {
        const payload = job.payload as { progressCardIds: string[] };
        const total = payload.progressCardIds.length || 1;
        let done = 0;
        await Promise.all(
          payload.progressCardIds.map((cardId) =>
            aiSemaphore.run(async () => {
              const card = await prisma.progressCard.findUnique({
                where: { id: cardId },
                include: { student: true },
              });
              if (card) {
                const remark =
                  card.percentage >= 85
                    ? `${card.student.firstName} demonstrates strong clarity across subjects and consistent classroom discipline.`
                    : `${card.student.firstName} is making steady progress; regular revision in core topics is encouraged.`;
                await prisma.progressCard.update({
                  where: { id: card.id },
                  data: { teacherRemarks: remark },
                });
              }
              done++;
              await updateProgress(Math.round((done / total) * 100));
            })
          )
        );
        result = { updatedCount: done };
      } else {
        result = { ok: true };
      }

      const completed = await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { status: 'COMPLETED', progressPct: 100, result: result as Prisma.InputJsonValue },
      });
      this.emitJobUpdate(completed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Job execution error';
      const canRetry = job.attempts < job.maxAttempts;
      const delaySec = job.attempts === 1 ? 2 : job.attempts === 2 ? 8 : 30;
      const updated = await prisma.backgroundJob.update({
        where: { id: job.id },
        data: {
          status: canRetry ? 'PENDING' : 'FAILED',
          error: message,
          runAt: canRetry ? new Date(Date.now() + delaySec * 1000) : job.runAt,
        },
      });
      this.emitJobUpdate(updated);
    }
  }

  async runMorningRiskSweep() {
    if (this.isSweeping || this.stopped) return;
    this.isSweeping = true;
    try {
      const schools = await prisma.school.findMany({ where: { isActive: true }, select: { id: true } });
      const today = new Date().toISOString().slice(0, 10);
      for (const s of schools) {
        await prisma.studentAttendance.count({ where: { schoolId: s.id, date: today } });
      }
    } finally {
      this.isSweeping = false;
    }
  }
}

export const jobQueue = new JobQueue();
