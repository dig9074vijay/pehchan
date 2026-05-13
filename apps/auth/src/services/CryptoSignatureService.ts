import crypto from 'crypto';
import { Service } from 'typedi';
import { DeviceKeyAlgorithm } from '../enum/AuthEnum';

@Service()
export class CryptoSignatureService {
  validatePublicKey(publicKeyPem: string, algorithm: DeviceKeyAlgorithm): void {
    const key = crypto.createPublicKey(publicKeyPem);
    const details = key.asymmetricKeyDetails;

    if (key.asymmetricKeyType === 'ed25519' && algorithm === DeviceKeyAlgorithm.ED25519) {
      return;
    }

    if (key.asymmetricKeyType === 'rsa' && algorithm === DeviceKeyAlgorithm.RSA_2048 && details?.modulusLength === 2048) {
      return;
    }

    throw new Error('Public key does not match the requested algorithm');
  }

  verifySignature(input: { algorithm: DeviceKeyAlgorithm; publicKeyPem: string; nonce: string; signature: string }): boolean {
    const signature = Buffer.from(input.signature, 'base64url');
    const payload = Buffer.from(input.nonce, 'utf8');

    if (input.algorithm === DeviceKeyAlgorithm.ED25519) {
      return crypto.verify(null, payload, input.publicKeyPem, signature);
    }

    return crypto.verify('RSA-SHA256', payload, input.publicKeyPem, signature);
  }
}
