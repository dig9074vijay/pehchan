import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Service } from 'typedi';
import { Readable } from 'stream';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;
const R2_PUBLIC_DOMAIN = process.env.R2_PUBLIC_DOMAIN;

@Service()
export class StorageClient {
  private s3: S3Client;
  private bucket: string;

  constructor() {
    const missing = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME'].filter((k) => !process.env[k]);
    if (missing.length > 0) {
      console.warn(`[StorageClient] WARNING: Missing R2 env vars: ${missing.join(', ')} — uploads will fail at runtime`);
    }

    this.bucket = R2_BUCKET_NAME;
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
      },
    });
  }

  /**
   * Store an object under bucket/key — mirrors Go StorageClient.StoreObject.
   * The bucket argument is used as a path prefix so the single R2 bucket acts
   * like multiple logical buckets: `<bucket>/<key>`.
   */
  async storeObject(bucket: string, key: string, buffer: Buffer): Promise<{ success: boolean; url: string }> {
    const objectKey = `${bucket}/${key}`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        Body: buffer,
      })
    );
    const url = R2_PUBLIC_DOMAIN
      ? `https://${R2_PUBLIC_DOMAIN}/${objectKey}`
      : `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${this.bucket}/${objectKey}`;
    console.log(`[StorageClient] storeObject uploaded: ${url}`);
    return { success: true, url };
  }

  /**
   * Retrieve an object stored via storeObject.
   */
  async getObject(bucket: string, key: string): Promise<{ success: boolean; buffer?: Buffer }> {
    const objectKey = `${bucket}/${key}`;
    const response = await this.s3.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      })
    );
    const stream = response.Body as Readable;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return { success: true, buffer: Buffer.concat(chunks) };
  }

  /**
   * Delete an object stored via storeObject.
   */
  async deleteObject(bucket: string, key: string): Promise<{ success: boolean }> {
    const objectKey = `${bucket}/${key}`;
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      })
    );
    return { success: true };
  }

  /**
   * Check whether an object exists.
   */
  async objectExists(bucket: string, key: string): Promise<boolean> {
    const objectKey = `${bucket}/${key}`;
    try {
      await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: objectKey }));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Upload a document at an arbitrary path and return its public/signed URL.
   * Used by income-proof and other document upload flows.
   */
  async uploadDocument(path: string, buffer: Buffer): Promise<string> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: path,
        Body: buffer,
      })
    );
    const url = R2_PUBLIC_DOMAIN
      ? `https://${R2_PUBLIC_DOMAIN}/${path}`
      : `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${this.bucket}/${path}`;
    console.log(`[StorageClient] uploadDocument uploaded: ${url}`);
    return url;
  }

  /**
   * Return a pre-signed URL valid for 1 hour (for private file access).
   */
  async getDocumentUrl(path: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: path });
    return getSignedUrl(this.s3, command, { expiresIn: 3600 });
  }
}
