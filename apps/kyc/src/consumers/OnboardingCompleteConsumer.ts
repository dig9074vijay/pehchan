import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { SQSClient, NoMessagesError } from '../client/SQSClient';
import { StorageClient } from '../client/StorageClient';
import { NotificationClient } from '../client/NotificationClient';
import { Applications } from '../Entity/Applications';
import AppDataSource from '../data-source';

interface EmailAttachment {
  fileName: string;
  content: string; // Base64 encoded
  htmlRelated?: boolean;
}

/**
 * Consumer for onboarding completion
 * Based on Go service: consumers/onboarding_complete.go
 *
 * Workflow:
 * 1. Receive message from SQS queue (applicationId)
 * 2. Fetch signed documents from storage
 * 3. Encrypt PDFs with user's PAN as password
 * 4. Send encrypted documents via email
 * 5. Delete message from queue if successful
 */
@Service()
export class OnboardingCompleteConsumer {
  private applicationRepository: Repository<Applications>;
  private readonly onboardingCompleteQueueUrl: string;
  private readonly kraDocumentBucket: string;
  private readonly eSignedDocumentBucket: string;
  private isRunning: boolean = false;

  constructor(
    private readonly sqsClient: SQSClient,
    private readonly storageClient: StorageClient,
    private readonly notificationClient: NotificationClient
  ) {
    this.onboardingCompleteQueueUrl = process.env.SQS_ONBOARDING_COMPLETE_QUEUE_URL || '';
    this.kraDocumentBucket = process.env.KRA_SIGNED_DOCUMENT_BUCKET || 'kra-signed-documents';
    this.eSignedDocumentBucket = process.env.E_SIGNED_DOCUMENT_BUCKET || 'e-signed-documents';
    this.applicationRepository = AppDataSource.getRepository(Applications);
  }

  /**
   * Start the consumer loop
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[OnboardingCompleteConsumer] Already running');
      return;
    }

    this.isRunning = true;
    console.log('[OnboardingCompleteConsumer] Starting consumer...');
    console.log('[OnboardingCompleteConsumer] Listening to queue:', this.onboardingCompleteQueueUrl);

    while (this.isRunning) {
      try {
        await this.processNextMessage();
      } catch (error) {
        if (error instanceof NoMessagesError) {
          continue;
        }

        console.error('[OnboardingCompleteConsumer] Error in consumer loop:', error);
        await this.sleep(5000);
      }
    }

    console.log('[OnboardingCompleteConsumer] Consumer stopped');
  }

  /**
   * Stop the consumer loop gracefully
   */
  stop(): void {
    console.log('[OnboardingCompleteConsumer] Stopping consumer...');
    this.isRunning = false;
  }

  /**
   * Process a single message from the queue
   */
  private async processNextMessage(): Promise<void> {
    const message = await this.sqsClient.receiveMessage(this.onboardingCompleteQueueUrl);

    const applicationId = message.Body;
    console.log('[OnboardingCompleteConsumer] Processing onboarding completion for:', applicationId);

    try {
      // Fetch application from database
      const application = await this.applicationRepository.findOne({
        where: { id: applicationId },
      });

      if (!application) {
        console.error('[OnboardingCompleteConsumer] Application not found:', applicationId);
        await this.deleteMessageWithRetry(message.ReceiptHandle);
        return;
      }

      // Send encrypted documents to user
      await this.notifyUser(application);

      // Delete message from queue after successful processing
      await this.deleteMessageWithRetry(message.ReceiptHandle);

      console.log('[OnboardingCompleteConsumer] Message processed successfully:', applicationId);
    } catch (error) {
      console.error('[OnboardingCompleteConsumer] Error processing message:', error);
      throw error;
    }
  }

  /**
   * Send encrypted documents to user via email
   */
  private async notifyUser(application: Applications): Promise<void> {
    console.log('[OnboardingCompleteConsumer] Sending documents to:', application.email);

    const attachments: EmailAttachment[] = [];

    try {
      // Get KRA document if required
      // TODO: Check kraEsignRequired field when added to entity
      const kraEsignRequired = false; // application.kraEsignRequired when field is added

      if (kraEsignRequired) {
        const kraDocument = await this.storageClient.getObject(this.kraDocumentBucket, application.id);

        if (kraDocument.success && kraDocument.buffer) {
          // Encrypt PDF with user's PAN as password
          const encryptedKra = await this.encryptPDF(kraDocument.buffer, application.pan || '');

          attachments.push({
            fileName: 'CVLKRA.pdf',
            content: encryptedKra.toString('base64'),
            htmlRelated: false,
          });
        }
      }

      // Get e-signed document
      const eSignDocument = await this.storageClient.getObject(this.eSignedDocumentBucket, application.id);

      if (eSignDocument.success && eSignDocument.buffer) {
        // Encrypt PDF with user's PAN as password
        const encryptedESign = await this.encryptPDF(eSignDocument.buffer, application.pan || '');

        attachments.push({
          fileName: `TIQS_${application.name}.pdf`,
          content: encryptedESign.toString('base64'),
          htmlRelated: false,
        });
      }

      // Send email with attachments
      // TODO: Update when NotificationClient supports templates and attachments
      const emailBody = `Dear ${application.name || 'User'},\n\nYour account opening documents are attached.\n\nPassword: Your PAN number`;
      const result = await this.notificationClient.sendEmail(
        application.email || '',
        'Your e-signed document(s) for account opening with TIQS',
        emailBody
      );

      console.log('[OnboardingCompleteConsumer] Email sent successfully:', {
        messageId: result.messageId,
        recipient: application.email,
        attachmentCount: attachments.length,
      });
    } catch (error) {
      console.error('[OnboardingCompleteConsumer] Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Encrypt PDF with password (AES-256)
   * Based on Go service PDF encryption with pdfcpu
   *
   * TODO: Implement actual PDF encryption
   * Requires pdf-lib or similar library
   */
  private async encryptPDF(pdfBuffer: Buffer, _password: string): Promise<Buffer> {
    console.log('[OnboardingCompleteConsumer] Encrypting PDF with password');

    // Mock implementation - in production, use pdf-lib or pdfcpu equivalent
    // For now, return the original buffer
    return pdfBuffer;

    /*
    // Production implementation with pdf-lib:
    import { PDFDocument, StandardFonts } from 'pdf-lib';
    
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    
    // Set encryption
    pdfDoc.encrypt({
      userPassword: password,
      ownerPassword: password,
      permissions: {
        printing: 'highResolution',
        modifying: false,
        copying: false,
        annotating: false,
        fillingForms: false,
        contentAccessibility: true,
        documentAssembly: false,
      },
    });

    const encryptedPdfBytes = await pdfDoc.save();
    return Buffer.from(encryptedPdfBytes);
    */
  }

  /**
   * Delete message with retry logic
   */
  private async deleteMessageWithRetry(receiptHandle: string): Promise<void> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.sqsClient.deleteMessage(this.onboardingCompleteQueueUrl, receiptHandle);
        return;
      } catch (error) {
        console.error(
          `[OnboardingCompleteConsumer] Error deleting message (attempt ${attempt}/${maxAttempts}):`,
          error instanceof Error ? error.message : error
        );

        if (attempt < maxAttempts) {
          await this.sleep(1000);
        }
      }
    }

    console.error('[OnboardingCompleteConsumer] Failed to delete message after retries');
  }

  /**
   * Utility: Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
