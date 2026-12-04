import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getChatHistory } from '../services/chatService';

export async function getMessages(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const teamId = req.params.id;
    const query = req.query as { before?: string; limit?: number };
    const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 50);
    const result = await getChatHistory(userId, teamId, query.before, limit);

    if ('error' in result) {
      if (result.error === 'team_not_found') {
        return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
      }
      return res.status(403).json({ success: false, data: null, message: 'Only team members can read this chat.' });
    }

    return res.status(200).json({
      success: true,
      data: result,
      message: 'Messages retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch messages.' });
  }
}
