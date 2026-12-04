import type { NextFunction, Request, Response } from 'express';
import { ContactMessage } from '../models/ContactMessage.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { appendAuditLog } from '../utils/logger.ts';

export async function submitContactMessage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, email, subject, message } = req.body as Record<string, unknown>;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof subject !== 'string' ||
      typeof message !== 'string'
    ) {
      next(new AppError('All contact form fields are required.', 400));
      return;
    }

    const contact = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });

    await appendAuditLog({
      action: 'CONTACT_SUBMITTED',
      details: `Contact inquiry from ${contact.email}: "${contact.subject}"`,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out. Your inquiry has been logged and saved.',
      contactId: contact._id.toString(),
    });
  } catch (err) {
    next(err);
  }
}
