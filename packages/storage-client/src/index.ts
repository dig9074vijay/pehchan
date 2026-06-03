import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;
const R2_PUBLIC_DOMAIN = process.env.R2_PUBLIC_DOMAIN;

export class StorageClient {
  private s3Client: S3Client;
  private bucket: string;

  constructor() {
    this.bucket = R2_BUCKET_NAME;
    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
      },
    });
  }

  /**
   * Store an object under bucket/key.
   * The bucket argument is used as a path prefix so the single R2 bucket acts
   * like multiple logical buckets: `<bucket>/<key>`.
   */
  async storeObject(bucket: string, key: string, buffer: Buffer): Promise<{ success: boolean; url: string }> {
    const objectKey = `${bucket}/${key}`;
    try {
      await this.s3Client.send(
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
    } catch (error) {
      console.error('[StorageClient] storeObject failed:', error);
      return { success: false, url: '' };
    }
  }

  /**
   * Retrieve an object by bucket/key.
   * Returns { success: false } if the object does not exist.
   */
  async getObject(bucket: string, key: string): Promise<{ success: boolean; buffer?: Buffer }> {
    const objectKey = `${bucket}/${key}`;
    try {
      const response = await this.s3Client.send(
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
    } catch (error: any) {
      if (error?.name === 'NoSuchKey' || error?.$metadata?.httpStatusCode === 404) {
        return { success: false };
      }
      throw error;
    }
  }

  /**
   * Delete an object by bucket/key.
   */
  async deleteObject(bucket: string, key: string): Promise<{ success: boolean }> {
    const objectKey = `${bucket}/${key}`;
    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
        })
      );
      return { success: true };
    } catch (error) {
      console.error('[StorageClient] deleteObject failed:', error);
      return { success: false };
    }
  }

  /**
   * Upload a document at an arbitrary path and return its public/signed URL.
   */
  async uploadDocument(path: string, buffer: Buffer): Promise<string> {
    try {
      await this.s3Client.send(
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
    } catch (error) {
      console.error('[StorageClient] uploadDocument failed:', error);
      throw error;
    }
  }

  /**
   * Return a pre-signed URL valid for 1 hour (for private file access).
   */
  async getDocumentUrl(path: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: path });
    return getSignedUrl(this.s3Client, command, { expiresIn: 3600 });
  }
}
