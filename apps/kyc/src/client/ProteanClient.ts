import { Service } from 'typedi';

@Service()
export class ProteanClient {
  /**
   * Mock PAN verification via Protean OPV
   */
  async verifyPAN(
    pan: string,
    _name: string,
    _dob: string
  ): Promise<{
    verified: boolean;
    name?: string;
    aadhaarSeedingStatus?: string;
  }> {
    console.log('[ProteanClient] Verifying PAN:', pan);

    return {
      verified: true,
      name: 'JOHN DOE',
      aadhaarSeedingStatus: 'Y',
    };
  }
}
