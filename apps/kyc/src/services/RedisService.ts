import Redis, { Cluster } from 'ioredis';
import { Inject, Service } from 'typedi';
import { RedisClientManager } from '../utils/RedisClientManager';
import { ResponseData } from '../classes/ResponseData';

@Service()
export class RedisService {
  @Inject()
  private redisClientManager!: RedisClientManager;

  private static redisClientName = 'RedisServiceClient';
  private client!: Redis | Cluster;

  public initialize() {
    this.client = this.redisClientManager.createNewClient(RedisService.redisClientName);
  }

  /** Basic SET */
  public async set(key: string, value: string): Promise<'OK' | null> {
    return await this.client.set(key, value);
  }

  /** GET */
  public async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  /** SET with expiry (in seconds) */
  public async setWithExpiry(key: string, value: string, ttlSeconds: number): Promise<'OK' | null> {
    return await this.client.set(key, value, 'EX', ttlSeconds);
  }

  /** DEL */
  public async del(key: string): Promise<number> {
    return await this.client.del(key);
  }

  /** Check if key exists */
  public async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  /** Increment counter */
  public async incr(key: string): Promise<number> {
    return await this.client.incr(key);
  }

  /** Get TTL (Time To Live) in seconds */
  public async ttl(key: string): Promise<number> {
    return await this.client.ttl(key);
  }

  /** Set expiry on existing key (in seconds) */
  public async expire(key: string, seconds: number): Promise<number> {
    return await this.client.expire(key, seconds);
  }

  /** Gracefully close connection */
  public async disconnect(): Promise<void> {
    console.info('RedisService Disconnecting...');
    await this.client.quit();
  }

  /** Access raw ioredis client if needed */
  public getRawClient(): Redis | Cluster {
    return this.client;
  }

  public async performOperation(requestBody: any): Promise<any> {
    try {
      let data = null;
      switch (requestBody.operation) {
        case 'set':
          data = await this.set(requestBody.key, requestBody.value);
          break;
        case 'get':
          data = await this.get(requestBody.key);
          break;
        case 'del':
          data = await this.del(requestBody.key);
          break;
        case 'setWithExpiry':
          data = await this.setWithExpiry(requestBody.key, requestBody.value, requestBody.ttlSeconds);
          break;
        default:
          console.error(`RedisService.performOperation: Unsupported operation ${requestBody.operation}`);
      }
      return ResponseData.build(200, 200, 'Success', data);
    } catch (e) {
      console.error(`RedisService.performOperation: failed ${JSON.stringify(requestBody)} ${e}`);
      return ResponseData.build(500, 500, 'Internal Server Error');
    }
  }
}
