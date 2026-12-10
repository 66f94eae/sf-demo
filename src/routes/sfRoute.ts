import express from 'express';
export const router = express.Router();
import { getTrack } from '../controllers/sfController.js';

router.post('/track', getTrack);
