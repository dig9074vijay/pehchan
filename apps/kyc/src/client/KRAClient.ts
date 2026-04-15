import { Service } from 'typedi';
import { KRAData } from '../interfaces/KYCTypes';

@Service()
export class KRAClient {
  /**
   * Mock PAN status check from KRA
   */
  async getPanStatus(pan: string): Promise<{
    exists: boolean;
    depositoryCode?: string;
  }> {
    console.log('[KRAClient] Checking PAN status for:', pan);

    return {
      exists: true,
      depositoryCode: 'NSDL',
    };
  }

  /**
   * Mock KYC details retrieval from KRA
   */
  async getKYCDetails(pan: string): Promise<{
    status: 'FOUND' | 'NOT_FOUND' | 'ERROR';
    data?: KRAData;
  }> {
    console.log('[KRAClient] Fetching KYC details for PAN:', pan);

    return {
      status: 'FOUND',
      data: {
        name: 'JOHN DOE',
        panNumber: pan,
        dateOfBirth: '01-01-1990',
        fatherName: 'JOHN DOE SR',
        gender: 'Male',
        maritalStatus: 'Single',
        occupation: 'Salaried',
        income: '5-10 Lakhs',
        currentAddress: {
          address: '123 Main Street',
          localityOrPostOffice: 'Downtown',
          districtOrCity: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
        permanentAddress: {
          address: '123 Main Street',
          localityOrPostOffice: 'Downtown',
          districtOrCity: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
        email: 'john.doe@example.com',
        phone: '9876543210',
        nationality: 'INDIAN',
      },
    };
  }
}
