/*
 *   created by mohdwaseem
 *   created on 05/11/25
 *   Time: 12:34pm
 *   To change this template use File | Settings | File and Code Templates.
 */

import { Service } from 'typedi';
import Redis, { Cluster } from 'ioredis';

@Service()
export class RedisClientManager {
  private redisClientPool: Map<string, Redis | Cluster>;

  constructor() {
    this.redisClientPool = new Map<string, Redis | Cluster>();
  }

  public createNewClient(key: string, opts?: any) {
    const redisHost = opts?.redisHost ?? process.env.REDIS_HOST!;
    const isUrl = redisHost?.startsWith('redis://') || redisHost?.startsWith('rediss://');

    const client: Redis | Cluster = isUrl
      ? new Redis(redisHost, {
          maxRetriesPerRequest: opts?.maxRetriesPerRequest,
          enableReadyCheck: opts?.enableReadyCheck,
        })
      : new Redis({
          host: redisHost,
          port: opts?.redisPort ?? Number(process.env.REDIS_PORT!),
          username: opts?.redisUserName ?? process.env.REDIS_USERNAME,
          password: opts?.redisPassword ?? process.env.REDIS_PASSWORD,
          maxRetriesPerRequest: opts?.maxRetriesPerRequest,
          enableReadyCheck: opts?.enableReadyCheck,
        });

    this.handleEvents(client, key);
    this.redisClientPool.set(key, client);
    return client;
  }

  private handleEvents(client: Redis | Cluster, key: string) {
    client.on('connect', () => {
      console.info(`Redis.${key} Connected...`);
    });

    client.on('ready', () => {
      console.info(`Redis.${key} Ready...`);
    });

    client.on('error', (err: any) => {
      console.error(`Redis.${key} error >>> ${err}`);
    });

    client.on('close', (err: any) => {
      console.error(`Redis.${key} closed >>> ${err}`);
    });

    client.on('reconnecting', () => {
      console.error(`Redis.${key} reconnecting...`);
    });
  }
}
