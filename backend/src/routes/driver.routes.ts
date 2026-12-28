import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant, authorize('DRIVER', 'SCHOOL_ADMIN', 'SUPER_ADMIN'));

async function resolveDriverRoute(req: AuthenticatedRequest) {
  const schoolId = req.tenantSchoolId!;
  const routeId = req.user!.assignedBusRouteId;
  if (routeId) {
    const route = await prisma.busRoute.findFirst({
      where: { id: routeId, schoolId },
      include: {
        students: {
          where: { isActive: true },
          select: {
            id: true,
            scholarNo: true,
            firstName: true,
            lastName: true,
            className: true,
            section: true,
            busStopName: true,
            fatherMobile: true,
          },
          orderBy: [{ className: 'asc' }, { firstName: 'asc' }],
        },
      },
    });
    if (route) return route;
  }

  // Fallback for admin previewing /driver
  if (req.user!.role === 'SCHOOL_ADMIN' || req.user!.role === 'SUPER_ADMIN') {
    const firstRoute = await prisma.busRoute.findFirst({
      where: { schoolId },
      include: {
        students: {
          where: { isActive: true },
          select: {
            id: true,
            scholarNo: true,
            firstName: true,
            lastName: true,
            className: true,
            section: true,
            busStopName: true,
            fatherMobile: true,
          },
          orderBy: [{ className: 'asc' }, { firstName: 'asc' }],
        },
      },
    });
    if (firstRoute) return firstRoute;
  }

  throw new HttpError(404, 'No bus route is assigned to your driver account.');
}

router.get('/route', async (req: AuthenticatedRequest, res) => {
  const route = await resolveDriverRoute(req);
  const today = new Date().toISOString().slice(0, 10);
  const todayLogs = await prisma.busBoardingLog.findMany({
    where: { schoolId: req.tenantSchoolId!, busRouteId: route.id, date: today },
    orderBy: { loggedAt: 'desc' },
  });
  res.json({ route, todayLogs });
});

router.post('/trip-status', async (req: AuthenticatedRequest, res) => {
  const route = await resolveDriverRoute(req);
  const { isOnline } = z.object({ isOnline: z.boolean() }).parse(req.body);
  const updated = await prisma.busRoute.update({
    where: { id: route.id },
    data: { isOnline, lastUpdated: new Date() },
  });
  res.json({ route: updated });
});

router.post('/location', async (req: AuthenticatedRequest, res) => {
  const route = await resolveDriverRoute(req);
  const data = z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      speedKmH: z.number().min(0).max(200).optional(),
    })
    .parse(req.body);

  const updated = await prisma.busRoute.update({
    where: { id: route.id },
    data: {
      currentLat: data.lat,
      currentLng: data.lng,
      speedKmH: data.speedKmH ?? 0,
      isOnline: true,
      lastUpdated: new Date(),
    },
  });

  res.json({
    ok: true,
    location: {
      lat: updated.currentLat,
      lng: updated.currentLng,
      speedKmH: updated.speedKmH,
      lastUpdated: updated.lastUpdated,
    },
  });
});

router.post('/boarding', async (req: AuthenticatedRequest, res) => {
  const route = await resolveDriverRoute(req);
  const data = z
    .object({
      studentId: z.string().min(1),
      tripType: z.enum(['PICKUP', 'DROP']).default('PICKUP'),
      action: z.enum(['BOARDED', 'DROPPED']).default('BOARDED'),
      stopName: z.string().min(1).default('Main Stop'),
    })
    .parse(req.body);

  const log = await prisma.busBoardingLog.create({
    data: {
      schoolId: req.tenantSchoolId!,
      busRouteId: route.id,
      studentId: data.studentId,
      date: new Date().toISOString().slice(0, 10),
      tripType: data.tripType,
      action: data.action,
      stopName: data.stopName,
    },
  });

  res.status(201).json({ log });
});

export default router;
