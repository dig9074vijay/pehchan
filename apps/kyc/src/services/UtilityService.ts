import { Inject, Service } from 'typedi';
import { BankRepository } from '../repository/BankRepository';
import { BranchRepository } from '../repository/BranchRepository';
import { PincodeRepository } from '../repository/PincodeRepository';

@Service()
export class UtilityService {
  @Inject()
  private bankRepository!: BankRepository;

  @Inject()
  private branchRepository!: BranchRepository;

  @Inject()
  private pincodeRepository!: PincodeRepository;

  async searchBanks(query: string): Promise<any> {
    try {
      const searchTerm = query.toUpperCase();
      const results = await this.bankRepository.searchByName(searchTerm);

      return {
        success: true,
        message: 'Banks found',
        data: { banks: results },
      };
    } catch (error) {
      console.error('[UtilityService] Search banks error:', error);
      return { success: false, message: 'Failed to search banks' };
    }
  }

  async getBankBranches(code: string): Promise<any> {
    try {
      const bankCode = code.toUpperCase();
      const bank = await this.bankRepository.findByCode(bankCode);

      if (!bank) {
        return { success: false, message: 'Bank not found' };
      }

      const branches = await this.branchRepository.findByBankCode(bankCode);

      return {
        success: true,
        message: 'Bank branches found',
        data: {
          bank: bank.name,
          code: bankCode,
          branches: branches,
        },
      };
    } catch (error) {
      console.error('[UtilityService] Get bank branches error:', error);
      return { success: false, message: 'Failed to get bank branches' };
    }
  }

  async verifyIFSC(ifsc: string): Promise<any> {
    try {
      const ifscCode = ifsc.toUpperCase();

      // Find branch by IFSC
      const branch = await this.branchRepository.findByIfsc(ifscCode);

      if (!branch) {
        // Try to find bank by IFSC prefix
        const bankCode = ifscCode.substring(0, 4);
        const bank = await this.bankRepository.findByCode(bankCode);
        console.log('>>>abk', bankCode, bank);
        if (!bank) {
          return { success: false, message: 'Invalid IFSC code', data: { valid: false } };
        }

        return {
          success: false,
          message: 'IFSC code not found in our database',
          data: { valid: false, bank: bank.name },
        };
      }

      return {
        success: true,
        message: 'IFSC code verified',
        data: {
          valid: true,
          bank: branch.bank.name,
          branch: branch.branch,
          address: branch.address,
          micr: branch.micr,
          city: branch.city,
          state: branch.state,
        },
      };
    } catch (error) {
      console.error('[UtilityService] Verify IFSC error:', error);
      return { success: false, message: 'Failed to verify IFSC' };
    }
  }

  async getPincodeDetails(pincode: string): Promise<any> {
    try {
      const pincodeData = await this.pincodeRepository.findByPincode(pincode);

      if (!pincodeData) {
        return { success: false, message: 'Pincode not found' };
      }

      return {
        success: true,
        message: 'Pincode details found',
        data: pincodeData,
      };
    } catch (error) {
      console.error('[UtilityService] Get pincode details error:', error);
      return { success: false, message: 'Failed to get pincode details' };
    }
  }
}
