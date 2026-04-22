import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { CDSLClient } from '../client/CDSLClient';
import { SQSClient, NoMessagesError } from '../client/SQSClient';
import { Applications } from '../Entity/Applications';
import AppDataSource from '../data-source';

/**
 * Consumer for DP (Depository Participant) registration
 * Based on Go service: consumers/dp_registration_consumer.go
 *
 * Workflow:
 * 1. Receive message from SQS queue (applicationId)
 * 2. Fetch application data from database
 * 3. Create CDSL/NSDL DP account
 * 4. Send message to backoffice queue
 * 5. Delete message from queue if successful
 */
@Service()
export class DPRegistrationConsumer {
  private applicationRepository: Repository<Applications>;
  private readonly dpQueueUrl: string;
  private readonly backofficeQueueUrl: string;
  private isRunning: boolean = false;

  constructor(
    private readonly sqsClient: SQSClient,
    private readonly cdslClient: CDSLClient
  ) {
    this.dpQueueUrl = process.env.SQS_DP_REGISTRATION_QUEUE_URL || '';
    this.backofficeQueueUrl = process.env.SQS_BACKOFFICE_QUEUE_URL || '';
    this.applicationRepository = AppDataSource.getRepository(Applications);
  }

  /**
   * Start the consumer loop
   * Continuously polls SQS queue for new DP registration requests
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[DPRegistrationConsumer] Already running');
      return;
    }

    this.isRunning = true;
    console.log('[DPRegistrationConsumer] Starting consumer...');
    console.log('[DPRegistrationConsumer] Listening to queue:', this.dpQueueUrl);

    while (this.isRunning) {
      try {
        await this.processNextMessage();
      } catch (error) {
        if (error instanceof NoMessagesError) {
          // No messages available, continue polling
          continue;
        }

        console.error('[DPRegistrationConsumer] Error in consumer loop:', error);
        // Wait before retrying
        await this.sleep(5000);
      }
    }

    console.log('[DPRegistrationConsumer] Consumer stopped');
  }

  /**
   * Stop the consumer loop gracefully
   */
  stop(): void {
    console.log('[DPRegistrationConsumer] Stopping consumer...');
    this.isRunning = false;
  }

  /**
   * Process a single message from the queue
   */
  private async processNextMessage(): Promise<void> {
    // Receive message from SQS
    const message = await this.sqsClient.receiveMessage(this.dpQueueUrl);

    const applicationId = message.Body;
    console.log('[DPRegistrationConsumer] Processing DP registration for application:', applicationId);

    try {
      // Fetch application from database
      const application = await this.applicationRepository.findOne({
        where: { id: applicationId },
      });

      if (!application) {
        console.error('[DPRegistrationConsumer] Application not found:', applicationId);
        // Delete message to prevent reprocessing
        await this.deleteMessageWithRetry(message.ReceiptHandle);
        return;
      }

      // Get nominees from database (if applicable)
      // TODO: Fetch from Nominees table when implemented
      const nominees = await this.getNominees(applicationId);

      // Format client ID (8-digit padded)
      const clientId = await this.getOrGenerateClientId(applicationId);
      const formattedClientId = clientId.toString().padStart(8, '0');

      // Create CDSL DP account
      const dpResponse = await this.cdslClient.createClientDP({
        clientId: formattedClientId,
        panNumber: application.pan || '',
        name: application.name || '',
        email: application.email || '',
        mobile: application.phone,
        dateOfBirth: application.dateOfBirth?.toISOString().split('T')[0] || '',
        address: application.currentAadhaarAddress?.addressLine1 || '',
        city: application.currentAadhaarAddress?.city || '',
        state: application.currentAadhaarAddress?.state || '',
        pincode: application.currentAadhaarAddress?.pincode || '',
        bankAccountNumber: application.accounts?.[0]?.accountNumber || '',
        bankIFSC: application.accounts?.[0]?.ifsc || '',
        nominees: nominees,
      });

      if (!dpResponse.success) {
        console.error('[DPRegistrationConsumer] Failed to create DP account:', dpResponse.error);
        // Don't delete message, let it retry
        return;
      }

      console.log('[DPRegistrationConsumer] DP account created successfully:', {
        applicationId,
        dpId: dpResponse.dpId,
        boId: dpResponse.boId,
      });

      // Update application with DP details
      await this.applicationRepository.update(applicationId, {
        // Add fields for dpId and boId when entity is updated
        // dpId: dpResponse.dpId,
        // boId: dpResponse.boId,
      });

      // Push to backoffice queue for next step
      console.log('[DPRegistrationConsumer] Pushing to backoffice queue');
      await this.sqsClient.sendMessageToQueue(this.backofficeQueueUrl, applicationId);

      // Delete message from queue after successful processing
      await this.deleteMessageWithRetry(message.ReceiptHandle);

      console.log('[DPRegistrationConsumer] Message processed successfully:', applicationId);
    } catch (error) {
      console.error('[DPRegistrationConsumer] Error processing message:', error);
      // Don't delete message, let SQS visibility timeout handle retry
      throw error;
    }
  }

  /**
   * Delete message with retry logic (based on Go retry.Do)
   */
  private async deleteMessageWithRetry(receiptHandle: string): Promise<void> {
    const maxAttempts = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.sqsClient.deleteMessage(this.dpQueueUrl, receiptHandle);
        return; // Success
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.error(`[DPRegistrationConsumer] Error deleting message (attempt ${attempt}/${maxAttempts}):`, lastError.message);

        if (attempt < maxAttempts) {
          await this.sleep(1000); // 1 second delay before retry
        }
      }
    }

    console.error('[DPRegistrationConsumer] Failed to delete message after retries');
  }

  /**
   * Get nominees for an application
   * TODO: Implement when Nominees table is created
   */
  private async getNominees(_applicationId: string): Promise<any[]> {
    // Mock for now
    return [];
  }

  /**
   * Get or generate client ID
   * TODO: Implement actual client ID generation logic
   */
  private async getOrGenerateClientId(_applicationId: string): Promise<number> {
    // Mock implementation - generate sequential ID
    // In production, this should fetch from database or generate based on your logic
    return Math.floor(Math.random() * 99999999) + 1;
  }

  /**
   * Utility: Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
