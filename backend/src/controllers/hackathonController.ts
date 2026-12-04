import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatHackathonDetail, formatHackathonSummary } from '../utils/formatters';
import { hackathonSummarySelect, publicHackathonSelect } from '../utils/queries';
import { parseJsonArray } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';
import { getHackathonNews } from '../services/hackathonSyncService';

export async function getUpcomingHackathons(req: Request, res: Response) {
  try {
    const { limit } = req.query as unknown as { limit: number };
    const today = new Date().toISOString().slice(0, 10);
    const cacheKey = `hackathons_upcoming:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const hackathons = await prisma.hackathon.findMany({
      where: {
        isActive: true,
        date: { gte: today },
      },
      take: limit,
      orderBy: { date: 'asc' },
      select: publicHackathonSelect,
    });

    const payload = {
      success: true,
      data: {
        hackathons: hackathons.map((hackathon) => ({
          _id: hackathon.id,
          title: hackathon.title,
          date: hackathon.date,
          registrationDeadline: hackathon.registrationDeadline,
          location: hackathon.location,
          tags: parseJsonArray(hackathon.tags),
        })),
      },
      message: 'Upcoming hackathons retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 60);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch upcoming hackathons.' });
  }
}

export async function getHackathons(req: Request, res: Response) {
  try {
    const { search, mode, active, upcoming, tag, city, page, limit } = req.query as unknown as {
      search?: string;
      mode?: string;
      active?: string;
      upcoming?: string;
      tag?: string;
      city?: string;
      page: number;
      limit: number;
    };

    const cacheKey = `hackathons_query:${search || ''}:${mode || ''}:${active || ''}:${upcoming || ''}:${tag || ''}:${city || ''}:${page}:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const skip = (page - 1) * limit;
    const where: any = {};
    // Public listings only show visible events. Admins use /api/admin/hackathons
    // when they need to see hidden rows.
    if (active !== 'false' && active !== 'all') where.isActive = true;
    if (active === 'false') where.isActive = false;
    if (mode) where.mode = mode;
    if (tag) where.tags = { contains: tag, mode: 'insensitive' };
    if (city) where.city = { equals: city, mode: 'insensitive' };
    if (upcoming === 'true') where.date = { gte: new Date().toISOString().slice(0, 10) };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { organizer: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { tags: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [hackathons, total] = await Promise.all([
      prisma.hackathon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'asc' },
        select: hackathonSummarySelect,
      }),
      prisma.hackathon.count({ where }),
    ]);

    const payload = {
      success: true,
      data: {
        hackathons: hackathons.map(formatHackathonSummary),
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
      message: 'Hackathons retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 60);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch hackathons.' });
  }
}

export async function getHackathonById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const cacheKey = `hackathon_detail:${id}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const hackathon = await prisma.hackathon.findUnique({ where: { id } });
    if (!hackathon) {
      return res.status(404).json({ success: false, data: null, message: 'Hackathon not found.' });
    }

    const payload = {
      success: true,
      data: formatHackathonDetail(hackathon),
      message: 'Hackathon details retrieved.',
    };
    await cache.set(cacheKey, payload, 60);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch hackathon.' });
  }
}

export async function registerForHackathon(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const hackathon = await prisma.hackathon.findUnique({ where: { id }, select: { id: true } });
    if (!hackathon) {
      return res.status(404).json({ success: false, data: null, message: 'Hackathon not found.' });
    }

    const existing = await prisma.hackathonParticipant.findUnique({
      where: { hackathonId_userId: { hackathonId: id, userId } },
    });

    if (existing) {
      await prisma.hackathonParticipant.delete({
        where: { hackathonId_userId: { hackathonId: id, userId } },
      });
      return res.status(200).json({
        success: true,
        data: { isRegistered: false },
        message: 'Registration cancelled.',
      });
    }

    await prisma.hackathonParticipant.create({ data: { hackathonId: id, userId } });
    return res.status(200).json({
      success: true,
      data: { isRegistered: true },
      message: 'Registered for hackathon successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to register for hackathon.' });
  }
}

export async function getHackathonCities(_req: Request, res: Response) {
  try {
    const cacheKey = 'hackathons_cities';
    const cached = await cache.get(cacheKey);
    if (cached) return res.status(200).json(cached);

    const groups = await prisma.hackathon.findMany({
      where: { isActive: true, city: { not: null } },
      select: { city: true },
      distinct: ['city'],
      orderBy: { city: 'asc' },
    });

    const payload = {
      success: true,
      data: {
        cities: groups
          .map((group) => group.city)
          .filter((city): city is string => Boolean(city && city.trim())),
      },
      message: 'Cities retrieved.',
    };
    await cache.set(cacheKey, payload, 300);
    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch cities.' });
  }
}

export async function getNews(_req: Request, res: Response) {
  try {
    const items = await getHackathonNews();
    return res.status(200).json({
      success: true,
      data: { items },
      message: 'Hackathon news retrieved.',
    });
  } catch {
    return res.status(200).json({ success: true, data: { items: [] }, message: 'Hackathon news unavailable.' });
  }
}
