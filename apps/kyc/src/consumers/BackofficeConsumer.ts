import { Service } from 'typedi';
import { Repository } from 'typeorm';
import { BackofficeClient, LeadStatus } from '../client/BackofficeClient';
import { SQSClient, NoMessagesError } from '../client/SQSClient';
import { Applications } from '../Entity/Applications';
import AppDataSource from '../data-source';

/**
 * Consumer for backoffice/ERP integration
 * Based on Go service: consumers/erp_user_consumer.go
 *
 * Workflow:
 * 1. Receive message from SQS queue (applicationId)
 * 2. Fetch application data from database
 * 3. Create/update backoffice client account
 * 4. Send message to onboarding completion queue
 * 5. Delete message from queue if successful
 */
@Service()
export class BackofficeConsumer {
  private applicationRepository: Repository<Applications>;
  private readonly backofficeQueueUrl: string;
  private readonly onboardingCompleteQueueUrl: string;
  private isRunning: boolean = false;

  constructor(
    private readonly sqsClient: SQSClient,
    private readonly backofficeClient: BackofficeClient
  ) {
    this.backofficeQueueUrl = process.env.SQS_BACKOFFICE_QUEUE_URL || '';
    this.onboardingCompleteQueueUrl = process.env.SQS_ONBOARDING_COMPLETE_QUEUE_URL || '';
    this.applicationRepository = AppDataSource.getRepository(Applications);
  }

  /**
   * Start the consumer loop
   * Continuously polls SQS queue for backoffice account creation requests
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[BackofficeConsumer] Already running');
      return;
    }

    this.isRunning = true;
    console.log('[BackofficeConsumer] Starting consumer...');
    console.log('[BackofficeConsumer] Listening to queue:', this.backofficeQueueUrl);

    while (this.isRunning) {
      try {
        await this.processNextMessage();
      } catch (error) {
        if (error instanceof NoMessagesError) {
          // No messages available, continue polling
          continue;
        }

        console.error('[BackofficeConsumer] Error in consumer loop:', error);
        // Wait before retrying
        await this.sleep(5000);
      }
    }

    console.log('[BackofficeConsumer] Consumer stopped');
  }

  /**
   * Stop the consumer loop gracefully
   */
  stop(): void {
    console.log('[BackofficeConsumer] Stopping consumer...');
    this.isRunning = false;
  }

  /**
   * Process a single message from the queue
   */
  private async processNextMessage(): Promise<void> {
    // Receive message from SQS
    const message = await this.sqsClient.receiveMessage(this.backofficeQueueUrl);

    const applicationId = message.Body;
    console.log('[BackofficeConsumer] Processing backoffice account for application:', applicationId);

    try {
      // Fetch application from database
      const application = await this.applicationRepository.findOne({
        where: { id: applicationId },
      });

      if (!application) {
        console.error('[BackofficeConsumer] Application not found:', applicationId);
        await this.deleteMessageWithRetry(message.ReceiptHandle);
        return;
      }

      // Get client code and DP details
      // TODO: Fetch from application entity when fields are added
      const clientCode = await this.getClientCode(applicationId);
      const dpId = ''; // application.dpId when field is added
      const boId = ''; // application.boId when field is added

      // Create client account in backoffice
      const clientResponse = await this.backofficeClient.createClient({
        leadId: `LEAD-${application.phone}`,
        clientCode: clientCode,
        panNumber: application.pan || '',
        dpId: dpId,
        boId: boId,
        segments: application.segments || [],
      });

      if ('statusCode' in clientResponse) {
        console.error('[BackofficeConsumer] Failed to create client:', clientResponse.errorMessage);
        // Don't delete message, let it retry
        return;
      }

      console.log('[BackofficeConsumer] Client account created successfully:', {
        applicationId,
        clientCode: clientResponse.clientCode,
        status: clientResponse.status,
      });

      // Update application status
      await this.applicationRepository.update(applicationId, {
        currentStep: 'COMPLETED',
        // Add clientCode field when entity is updated
        // clientCode: clientResponse.clientCode,
      });

      // Convert lead to "Converted" status
      const leadId = `LEAD-${application.phone}`;
      await this.backofficeClient.updateLead(leadId, {
        status: LeadStatus.CONVERTED,
      });

      // Push to onboarding completion queue
      console.log('[BackofficeConsumer] Pushing to onboarding completion queue');
      await this.sqsClient.sendMessageToQueue(this.onboardingCompleteQueueUrl, applicationId);

      // Delete message from queue after successful processing
      await this.deleteMessageWithRetry(message.ReceiptHandle);

      console.log('[BackofficeConsumer] Message processed successfully:', applicationId);
    } catch (error) {
      console.error('[BackofficeConsumer] Error processing message:', error);
      throw error;
    }
  }

  /**
   * Delete message with retry logic
   */
  private async deleteMessageWithRetry(receiptHandle: string): Promise<void> {
    const maxAttempts = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.sqsClient.deleteMessage(this.backofficeQueueUrl, receiptHandle);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.error(`[BackofficeConsumer] Error deleting message (attempt ${attempt}/${maxAttempts}):`, lastError.message);

        if (attempt < maxAttempts) {
          await this.sleep(1000);
        }
      }
    }

    console.error('[BackofficeConsumer] Failed to delete message after retries');
  }

  /**
   * Get or generate client code (UCC)
   * TODO: Implement actual client code generation logic
   */
  private async getClientCode(_applicationId: string): Promise<string> {
    // Mock implementation - generate UCC
    // In production, this should be sequential or follow your naming convention
    const randomCode = Math.floor(Math.random() * 900000) + 100000;
    return `UCC${randomCode}`;
  }

  /**
   * Utility: Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
