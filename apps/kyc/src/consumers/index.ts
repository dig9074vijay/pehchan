import 'reflect-metadata';
import { Container } from 'typedi';
import AppDataSource from '../data-source';
import { DPRegistrationConsumer } from './DPRegistrationConsumer';
import { BackofficeConsumer } from './BackofficeConsumer';
import { OnboardingCompleteConsumer } from './OnboardingCompleteConsumer';

/**
 * Consumer Manager - Starts and manages all SQS consumers
 * Based on Go service consumer initialization pattern
 *
 * Usage:
 *   npm run consumers           # Start all consumers
 *   npm run consumers:dp        # Start DP registration consumer only
 *   npm run consumers:backoffice # Start backoffice consumer only
 *   npm run consumers:complete  # Start onboarding complete consumer only
 */
class ConsumerManager {
  private dpConsumer?: DPRegistrationConsumer;
  private backofficeConsumer?: BackofficeConsumer;
  private onboardingCompleteConsumer?: OnboardingCompleteConsumer;
  private shutdownHandlers: Array<() => void> = [];

  async initialize(): Promise<void> {
    console.log('[ConsumerManager] Initializing consumers...');

    // Initialize database connection
    try {
      await AppDataSource.initialize();
      console.log('[ConsumerManager] Database connected');
    } catch (error) {
      console.error('[ConsumerManager] Database connection failed:', error);
      throw error;
    }

    // Get consumer instances from DI container
    this.dpConsumer = Container.get(DPRegistrationConsumer);
    this.backofficeConsumer = Container.get(BackofficeConsumer);
    this.onboardingCompleteConsumer = Container.get(OnboardingCompleteConsumer);

    // Setup graceful shutdown
    this.setupShutdownHandlers();
  }

  /**
   * Start all consumers
   */
  async startAll(): Promise<void> {
    console.log('[ConsumerManager] Starting all consumers...\n');

    await this.startDPRegistrationConsumer();
    await this.startBackofficeConsumer();
    await this.startOnboardingCompleteConsumer();

    console.log('\n[ConsumerManager] All consumers started successfully');
    console.log('[ConsumerManager] Press Ctrl+C to stop\n');
  }

  /**
   * Start only DP registration consumer
   */
  async startDPRegistrationConsumer(): Promise<void> {
    if (!this.dpConsumer) {
      throw new Error('Consumers not initialized. Call initialize() first.');
    }

    console.log('[ConsumerManager] Starting DP Registration Consumer...');
    // Run in background (don't await)
    this.dpConsumer.start().catch((error) => {
      console.error('[ConsumerManager] DP Consumer crashed:', error);
    });

    this.shutdownHandlers.push(() => this.dpConsumer?.stop());
  }

  /**
   * Start only backoffice consumer
   */
  async startBackofficeConsumer(): Promise<void> {
    if (!this.backofficeConsumer) {
      throw new Error('Consumers not initialized. Call initialize() first.');
    }

    console.log('[ConsumerManager] Starting Backoffice Consumer...');
    // Run in background (don't await)
    this.backofficeConsumer.start().catch((error) => {
      console.error('[ConsumerManager] Backoffice Consumer crashed:', error);
    });

    this.shutdownHandlers.push(() => this.backofficeConsumer?.stop());
  }

  /**
   * Start only onboarding complete consumer
   */
  async startOnboardingCompleteConsumer(): Promise<void> {
    if (!this.onboardingCompleteConsumer) {
      throw new Error('Consumers not initialized. Call initialize() first.');
    }

    console.log('[ConsumerManager] Starting Onboarding Complete Consumer...');
    // Run in background (don't await)
    this.onboardingCompleteConsumer.start().catch((error) => {
      console.error('[ConsumerManager] Onboarding Complete Consumer crashed:', error);
    });

    this.shutdownHandlers.push(() => this.onboardingCompleteConsumer?.stop());
  }

  /**
   * Setup graceful shutdown handlers
   */
  private setupShutdownHandlers(): void {
    const shutdown = async (signal: string) => {
      console.log(`\n[ConsumerManager] Received ${signal}, shutting down gracefully...`);

      // Stop all consumers
      for (const handler of this.shutdownHandlers) {
        handler();
      }

      // Wait a bit for consumers to finish current tasks
      await new Promise((resolve) => setTimeout(resolve, 5000));

      // Close database connection
      if (AppDataSource.isInitialized) {
        await AppDataSource.destroy();
        console.log('[ConsumerManager] Database connection closed');
      }

      console.log('[ConsumerManager] Shutdown complete');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

/**
 * Main entry point
 */
async function main() {
  const consumerType = process.argv[2] || 'all';

  const manager = new ConsumerManager();

  try {
    await manager.initialize();

    switch (consumerType) {
      case 'all':
        await manager.startAll();
        break;

      case 'dp':
      case 'dp-registration':
        await manager.startDPRegistrationConsumer();
        console.log('[ConsumerManager] DP Registration Consumer started');
        break;

      case 'backoffice':
      case 'erp':
        await manager.startBackofficeConsumer();
        console.log('[ConsumerManager] Backoffice Consumer started');
        break;

      case 'complete':
      case 'onboarding-complete':
        await manager.startOnboardingCompleteConsumer();
        console.log('[ConsumerManager] Onboarding Complete Consumer started');
        break;

      default:
        console.error(`[ConsumerManager] Unknown consumer type: ${consumerType}`);
        console.log('Available options: all, dp, backoffice, complete');
        process.exit(1);
    }

    // Keep process running
    await new Promise(() => {});
  } catch (error) {
    console.error('[ConsumerManager] Fatal error:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { ConsumerManager };
