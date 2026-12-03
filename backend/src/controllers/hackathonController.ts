import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/redis';
import { formatHackathon } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';

export async function getHackathons(req: Request, res: Response) {
  try {
    const { search, mode, active, upcoming, tag } = req.query as {
      search?: string;
      mode?: string;
      active?: string;
      upcoming?: string;
      tag?: string;
    };

    const cacheKey = `hackathons_query:${search || ''}:${mode || ''}:${active || ''}:${upcoming || ''}:${tag || ''}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const where: any = {};

    if (active === 'true') {
      where.isActive = true;
    }

    if (mode) {
      where.mode = mode;
    }

    if (tag) {
      where.tags = { contains: tag, mode: 'insensitive' };
    }

    if (upcoming === 'true') {
      where.date = { gte: new Date().toISOString().slice(0, 10) };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { organizer: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const hackathons = await prisma.hackathon.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    const payload = {
      success: true,
      data: hackathons.map(formatHackathon),
      message: 'Hackathons retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 60);

    return res.status(200).json(payload);
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch hackathons.' });
  }
}

export async function getHackathonById(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const hackathon = await prisma.hackathon.findUnique({ where: { id } });

    if (!hackathon) {
      return res.status(404).json({ success: false, data: null, message: 'Hackathon not found.' });
    }

    return res.status(200).json({
      success: true,
      data: formatHackathon(hackathon),
      message: 'Hackathon details retrieved.',
    });
  } catch (error: any) {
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

    const hackathon = await prisma.hackathon.findUnique({ where: { id } });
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
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to register for hackathon.' });
  }
}
