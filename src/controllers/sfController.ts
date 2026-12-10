/**
 * @file Express route handler for querying SF Express shipment tracking details.
 * @author Leon
 */

import type { Request, Response } from 'express';
import { queryTrack, type ResLang } from '../services/sf/sfApi.js';

/**
 * Request body shape for the shipment tracking endpoint.
 */
interface TrackRequestBody {
  trackingNo?: string;
  phoneLast4?: string;
  lang?: ResLang | string;
}

/**
 * Standard JSON API response envelope.
 */
interface ApiResponse<T> {
  code: number;
  msg: string;
  data?: T;
}

/**
 * Handles `POST /api/sf/track` requests and returns shipment route milestones.
 *
 * @param req - Express request carrying waybill number, phone suffix, and language.
 * @param res - Express response used to return JSON results.
 */
export async function getTrack(
  req: Request<Record<string, string>, unknown, TrackRequestBody>,
  res: Response
): Promise<Response<ApiResponse<unknown>>> {
  try {
    const { trackingNo, phoneLast4 = '', lang = 'zh-CN' } = req.body ?? {};

    if (!trackingNo || !trackingNo.trim()) {
      return res.status(400).json({ code: -1, msg: 'trackingNo is required' });
    }

    // SF5171235633355 for test
    // Query tracking milestones from SF service layer
    const trackList = await queryTrack(trackingNo.trim(), phoneLast4.trim(), lang);
    return res.json({ code: 0, msg: 'ok', data: trackList });
  } catch (err: unknown) {
    // Extract error message safely under strict TypeScript unknown catch handling
    const message = err instanceof Error ? err.message : 'query error';
    return res.status(500).json({ code: -1, msg: message });
  }
}
