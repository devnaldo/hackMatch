import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/redis';
import { formatProjectIdea, parseJsonArray } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';

export async function getProjectIdeas(req: Request, res: Response) {
  try {
    const { domain, search, sort } = req.query as { domain?: string; search?: string; sort?: string };

    const cacheKey = `ideas_query:${domain || ''}:${search || ''}:${sort || ''}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const where: any = {};
    if (domain) where.domain = domain;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const ideas = await prisma.projectIdea.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { submittedBy: true },
    });

    const formatted = ideas.map(formatProjectIdea);
    if (sort === 'upvotes') {
      formatted.sort((a, b) => (b?.upvotes.length || 0) - (a?.upvotes.length || 0));
    }

    const payload = {
      success: true,
      data: formatted,
      message: 'Project ideas retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 30);

    return res.status(200).json(payload);
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch project ideas.' });
  }
}

export async function createProjectIdea(req: AuthRequest, res: Response) {
  try {
    const submittedById = req.user?.id;
    const { title, domain, description, tags } = req.body;

    if (!submittedById) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const idea = await prisma.projectIdea.create({
      data: {
        title,
        domain,
        description,
        submittedById,
        tags: JSON.stringify(Array.isArray(tags) ? tags : []),
        upvotes: JSON.stringify([submittedById]),
      },
      include: { submittedBy: true },
    });

    await cache.delPattern('ideas_query');

    return res.status(201).json({
      success: true,
      data: formatProjectIdea(idea),
      message: 'Project idea submitted successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to create project idea.' });
  }
}

export async function upvoteIdea(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const idea = await prisma.projectIdea.findUnique({ where: { id } });
    if (!idea) {
      return res.status(404).json({ success: false, data: null, message: 'Project idea not found.' });
    }

    let upvotes = parseJsonArray(idea.upvotes);
    if (upvotes.includes(userId)) {
      upvotes = upvotes.filter((u) => u !== userId);
    } else {
      upvotes.push(userId);
    }

    const updated = await prisma.projectIdea.update({
      where: { id },
      data: { upvotes: JSON.stringify(upvotes) },
      include: { submittedBy: true },
    });

    await cache.delPattern('ideas_query');

    return res.status(200).json({
      success: true,
      data: formatProjectIdea(updated),
      message: 'Upvote toggled.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to upvote idea.' });
  }
}

export async function deleteProjectIdea(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const idea = await prisma.projectIdea.findUnique({ where: { id } });
    if (!idea) {
      return res.status(404).json({ success: false, data: null, message: 'Project idea not found.' });
    }

    if (idea.submittedById !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Only the author or an admin can delete this idea.' });
    }

    await prisma.projectIdea.delete({ where: { id } });
    await cache.delPattern('ideas_query');

    return res.status(200).json({ success: true, data: null, message: 'Project idea deleted.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete project idea.' });
  }
}
