import { logger } from '../lib/logger';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

class ConsoleEmailProvider implements EmailProvider {
  async send(m: EmailMessage) {
    logger.info(`\n--- EMAIL to ${m.to} ---\n${m.subject}\n\n${m.text}\n------------------`);
  }
}

// Swap implementation here when you add Resend/Brevo
export const emailProvider: EmailProvider = new ConsoleEmailProvider();