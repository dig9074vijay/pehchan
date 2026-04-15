import { Service } from 'typedi';

@Service()
export class StorageClient {
  /**
   * Mock S3 object storage
   */
  async storeObject(bucket: string, key: string, buffer: Buffer): Promise<{ success: boolean; url: string }> {
    console.log('[StorageClient] Storing object:', { bucket, key, size: buffer.length });

    return {
      success: true,
      url: `https://mock-storage.s3.amazonaws.com/${bucket}/${key}`,
    };
  }

  /**
   * Mock S3 object retrieval
   */
  async getObject(bucket: string, key: string): Promise<{ success: boolean; buffer?: Buffer }> {
    console.log('[StorageClient] Retrieving object:', { bucket, key });

    // Return mock buffer
    return {
      success: true,
      buffer: Buffer.from('mock file content'),
    };
  }

  /**
   * Mock object deletion
   */
  async deleteObject(bucket: string, key: string): Promise<{ success: boolean }> {
    console.log('[StorageClient] Deleting object:', { bucket, key });

    return {
      success: true,
    };
  }

  /**
   * Mock object existence check
   */
  async objectExists(bucket: string, key: string): Promise<boolean> {
    console.log('[StorageClient] Checking object existence:', { bucket, key });

    return true;
  }

  /**
   * Upload document and return URL
   */
  async uploadDocument(path: string, buffer: Buffer): Promise<string> {
    console.log('[StorageClient] Uploading document:', { path, size: buffer.length });

    const url = `https://mock-storage.s3.amazonaws.com/${path}`;
    return url;
  }

  /**
   * Get document URL (signed URL for private files)
   */
  async getDocumentUrl(path: string): Promise<string> {
    console.log('[StorageClient] Getting document URL:', { path });

    return `https://mock-storage.s3.amazonaws.com/${path}?signature=mock-signature`;
  }
}
