import { Request, Response } from 'express';

export const logger = async (req: Request, res: Response): Promise<void> => {
    res.json({
        status: 'success',
        message: 'request recorded successfully'
    });
};