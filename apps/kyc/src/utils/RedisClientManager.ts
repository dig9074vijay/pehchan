/*
 *   created by mohdwaseem
 *   created on 05/11/25
 *   Time: 12:34pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import Redis from 'ioredis';

export let redisClientManager: RedisClientManager;

export async function createRedisConnection() {
  redisClientManager = await RedisClientManager.getInstance();
}

export class RedisClientManager {
  static KEY_PREFIX: string = process.env.SERVICE_NAME || 'pehchan';
  private client: Redis | null = null;
  private static instance: RedisClientManager;

  private constructor() {
    // Private constructor to prevent direct instantiation
  }

  public static async getInstance(): Promise<RedisClientManager> {
    if (!RedisClientManager.instance) {
      RedisClientManager.instance = new RedisClientManager();
      await RedisClientManager.instance.createConnection();
    }
    return RedisClientManager.instance;
  }

  public async get(key: string): Promise<string | null> {
    if (!this.client) throw new Error('Redis client not initialized');
    const value = await this.client.get(this.prefixedKey(key));

    return value;
  }

  public async set(key: string, value: string, options: any = {}): Promise<'OK' | null> {
    if (!this.client) throw new Error('Redis client not initialized');

    if (options.EX) {
      return await this.client.set(this.prefixedKey(key), value, 'EX', options.EX);
    } else if (options.PX) {
      return await this.client.set(this.prefixedKey(key), value, 'PX', options.PX);
    } else if (options.NX) {
      return await this.client.set(this.prefixedKey(key), value, 'NX');
    }
    return await this.client.set(this.prefixedKey(key), value);
  }

  public async del(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.del(this.prefixedKey(key));
  }

  /** SET with expiry (in seconds) - convenience method */
  public async setWithExpiry(key: string, value: string, ttlSeconds: number): Promise<'OK' | null> {
    return await this.set(key, value, { EX: ttlSeconds });
  }

  public async incr(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.incr(this.prefixedKey(key));
  }

  public async incrby(key: string, increment: number): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.incrby(this.prefixedKey(key), increment);
  }

  public async decr(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.decr(this.prefixedKey(key));
  }

  // List operations
  public async lpush(key: string, value: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.lpush(this.prefixedKey(key), value);
  }

  public async rpush(key: string, ...values: string[]): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.rpush(this.prefixedKey(key), ...values);
  }

  public async lpop(key: string): Promise<string | null> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.lpop(this.prefixedKey(key));
  }

  public async rpop(key: string): Promise<string | null> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.rpop(this.prefixedKey(key));
  }

  public async lrange(key: string, start: number, end: number): Promise<string[]> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.lrange(this.prefixedKey(key), start, end);
  }

  public async lrem(key: string, value: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.lrem(this.prefixedKey(key), 0, value);
  }

  public async llen(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.llen(this.prefixedKey(key));
  }

  public async lindex(key: string, index: number): Promise<string | null> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.lindex(this.prefixedKey(key), index);
  }

  // TTL operations
  public async expire(key: string, seconds: number): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.expire(this.prefixedKey(key), seconds);
  }

  public async expireat(key: string, timestamp: number): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.expireat(this.prefixedKey(key), timestamp);
  }

  public async ttl(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.ttl(this.prefixedKey(key));
  }

  // Set operations
  public async sadd(key: string, ...members: string[]): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.sadd(this.prefixedKey(key), ...members);
  }

  public async smembers(key: string): Promise<string[]> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.smembers(this.prefixedKey(key));
  }

  public async srem(key: string, ...members: string[]): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.srem(this.prefixedKey(key), ...members);
  }

  public async scard(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.scard(this.prefixedKey(key));
  }

  public async sismember(key: string, member: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.sismember(this.prefixedKey(key), member);
  }

  // Hash operations
  public async hset(key: string, field: string, value: string): Promise<number>;
  public async hset(key: string, obj: Record<string, any>): Promise<number>;
  public async hset(key: string, fieldOrObj: string | Record<string, any>, value?: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');

    if (typeof fieldOrObj === 'object') {
      const args: (string | number)[] = [];
      for (const [field, val] of Object.entries(fieldOrObj)) {
        args.push(field, val);
      }
      if (args.length === 0) return 0;
      return await this.client.hset(this.prefixedKey(key), ...args);
    } else {
      return await this.client.hset(this.prefixedKey(key), fieldOrObj, value!);
    }
  }

  public async hget(key: string, field: string): Promise<string | null> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.hget(this.prefixedKey(key), field);
  }

  public async hgetall(key: string): Promise<Record<string, string>> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.hgetall(this.prefixedKey(key));
  }

  public async hdel(key: string, ...fields: string[]): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.hdel(this.prefixedKey(key), ...fields);
  }

  public async hlen(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.hlen(this.prefixedKey(key));
  }

  public async hincrby(key: string, field: string, increment: number): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.hincrby(this.prefixedKey(key), field, increment);
  }

  // Utility methods
  public async exists(key: string): Promise<number> {
    if (!this.client) throw new Error('Redis client not initialized');
    return await this.client.exists(this.prefixedKey(key));
  }

  public async flushAll(): Promise<void> {
    if (!this.client) throw new Error('Redis client not initialized');

    const stream = this.client.scanStream({
      match: `${RedisClientManager.KEY_PREFIX}:*`,
      count: 1000,
    });

    stream.on('data', (keys: string[]) => {
      if (keys.length) {
        const pipeline = this.client!.pipeline();
        keys.forEach((key: string) => {
          pipeline.del(key);
        });
        pipeline.exec();
      }
    });

    return new Promise((resolve, reject) => {
      stream.on('end', () => {
        console.info(`Redis Cache Clear Done for Pattern ${RedisClientManager.KEY_PREFIX}`);
        resolve();
      });
      stream.on('error', (err) => {
        console.error(`Error during cache clear: ${err}`);
        reject(err);
      });
    });
  }

  public async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      console.info('Redis disconnected...');
    }
  }

  public getRawClient(): Redis | null {
    return this.client;
  }

  /** Utility method for generic Redis operations */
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
          console.error(`RedisClientManager.performOperation: Unsupported operation ${requestBody.operation}`);
      }
      return { success: true, statusCode: 200, message: 'Success', data };
    } catch (e) {
      console.error(`RedisClientManager.performOperation: failed ${JSON.stringify(requestBody)} ${e}`);
      return { success: false, statusCode: 500, message: 'Internal Server Error' };
    }
  }

  private prefixedKey(key: string): string {
    return `${RedisClientManager.KEY_PREFIX}:${key}`;
  }

  private async createConnection(): Promise<void> {
    if (this.client) {
      console.info('Redis client already exists. Returning existing connection...');
      return;
    }

    const url = process.env.REDIS_HOST || 'redis://localhost:6379';
    this.client = new Redis(url);

    this.client.on('connect', () => {
      console.info('Redis Connected...');
    });

    this.client.on('ready', () => {
      console.info('Redis Ready...');
    });

    this.client.on('error', (err: any) => {
      console.error(`Redis error >>> ${err}`);
    });

    this.client.on('close', () => {
      console.info('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      console.info('Redis reconnecting...');
    });
  }
}
