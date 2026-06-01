import { Service } from 'typedi';
import { StorageClient as BaseStorageClient } from '@pehchan/storage-client';

@Service()
export class StorageClient extends BaseStorageClient {}
