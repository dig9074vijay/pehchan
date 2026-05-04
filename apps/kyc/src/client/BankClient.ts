import { Service } from 'typedi';

@Service()
export class BankClient {
  /**
   * Mock IFSC lookup
   */
  async lookupIFSC(ifsc: string): Promise<{
    bank: string;
    branch: string;
    address: string;
    micr: string;
    city: string;
    state: string;
    pincode?: string;
  }> {
    console.log('[BankClient] Looking up IFSC:', ifsc);

    // Extract bank code from IFSC (first 4 characters)
    const bankCode = ifsc.substring(0, 4);
    const bankNames: Record<string, string> = {
      SBIN: 'STATE BANK OF INDIA',
      HDFC: 'HDFC BANK',
      ICIC: 'ICICI BANK',
      AXIS: 'AXIS BANK',
      KKBK: 'KOTAK MAHINDRA BANK',
    };

    return {
      bank: bankNames[bankCode] || 'MOCK BANK',
      branch: 'MAIN BRANCH',
      address: '123 Bank Street, Mumbai',
      micr: '400002001',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
    };
  }

  /**
   * Mock bank name verification (fuzzy matching)
   */
  calculateNameMatchScore(name1: string, name2: string): number {
    // Simple mock fuzzy matching
    const clean1 = name1.toLowerCase().replace(/[^a-z]/g, '');
    const clean2 = name2.toLowerCase().replace(/[^a-z]/g, '');

    if (clean1 === clean2) return 1.0;

    // Calculate similarity based on common characters
    const longer = clean1.length > clean2.length ? clean1 : clean2;
    const shorter = clean1.length > clean2.length ? clean2 : clean1;

    let matches = 0;
    for (let i = 0; i < shorter.length; i++) {
      if (longer.includes(shorter[i])) {
        matches++;
      }
    }

    return matches / longer.length;
  }

  /**
   * Extract pincode from bank address string
   * Looks for 6-digit pincode pattern in the address
   */
  extractPincodeFromAddress(address: string): string {
    const pincodeMatch = address.match(/\b\d{6}\b/);
    return pincodeMatch ? pincodeMatch[0] : '';
  }
}
