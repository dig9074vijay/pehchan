import { ulid } from 'ulid';

export function generateRandomId(): string {
  return ulid();
}
