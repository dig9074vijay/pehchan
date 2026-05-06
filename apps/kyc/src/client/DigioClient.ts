import { Service } from 'typedi';
import { DigioOCRResponse } from '../types';

@Service()
export class DigioClient {
  /**
   * Mock PAN card verification via OCR
   */
  async verifyPanCard(_imageBuffer: Buffer, _applicationId: string): Promise<DigioOCRResponse> {
    console.log('[DigioClient] Verifying PAN card for application:', _applicationId);

    // Mock successful PAN verification
    return {
      verified: true,
      idType: 'PAN',
      idNumber: 'ABCDE1234F',
      dob: '01-01-1990',
      fathersName: 'JOHN DOE SR',
      name: 'JOHN DOE',
    };
  }

  /**
   * Mock Aadhaar card verification via OCR
   */
  async verifyAadhaarCard(
    _frontBuffer: Buffer,
    _backBuffer: Buffer,
    applicationId: string
  ): Promise<{
    verified: boolean;
    name: string;
    dob: string;
    gender: string;
    address: {
      address: string;
      localityOrPostOffice: string;
      districtOrCity: string;
      state: string;
      pincode: string;
    };
  }> {
    console.log('[DigioClient] Verifying Aadhaar card for application:', applicationId);

    return {
      verified: true,
      name: 'JOHN DOE',
      dob: '15-01-1990',
      gender: 'Male',
      address: {
        address: '123 Main Street',
        localityOrPostOffice: 'Downtown',
        districtOrCity: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
      },
    };
  }

  /**
   * Mock face matching / liveness detection
   */
  async verifyFace(
    _selfieBuffer: Buffer,
    _aadhaarPhotoBuffer: Buffer,
    applicationId: string
  ): Promise<{
    verified: boolean;
    matchScore: number;
    liveness: boolean;
  }> {
    console.log('[DigioClient] Verifying face for application:', applicationId);

    return {
      verified: true,
      matchScore: 0.92,
      liveness: true,
    };
  }

  /**
   * Mock E-sign request generation
   */
  async generateESignRequest(
    applicationId: string,
    _documentBuffer: Buffer,
    _signingCoordinates: { x: number; y: number; page: number }[]
  ): Promise<{
    eSignId: string;
    token: string;
    redirectUrl: string;
  }> {
    console.log('[DigioClient] Generating E-sign request for application:', applicationId);

    const eSignId = `ESIGN_${applicationId}_${Date.now()}`;
    const token = `TOKEN_${Buffer.from(`${eSignId}:${Date.now()}`).toString('base64')}`;
    return {
      eSignId,
      token,
      redirectUrl: `https://mock-esign.digio.in/#/gateway/login/${eSignId}`,
    };
  }

  /**
   * Mock E-sign status check
   */
  async getESignStatus(eSignId: string): Promise<{
    status: 'pending' | 'completed' | 'failed';
    signedDocumentUrl?: string;
  }> {
    console.log('[DigioClient] Checking E-sign status for:', eSignId);

    return {
      status: 'completed',
      signedDocumentUrl: `https://mock-storage.com/signed/${eSignId}.pdf`,
    };
  }

  /**
   * Mock CKYC data retrieval
   */
  async getCKYCData(
    pan: string,
    dob: string
  ): Promise<{
    status: string;
    ckycNumber?: string;
    data?: any;
  }> {
    console.log('[DigioClient] Fetching CKYC data for PAN:', pan);

    return {
      status: 'FOUND',
      ckycNumber: '1234567890',
      data: {
        name: 'JOHN DOE',
        panNumber: pan,
        dateOfBirth: dob,
        aadhaarNumber: '1234',
        address: {
          address: '123 Main Street',
          localityOrPostOffice: 'Downtown',
          districtOrCity: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
      },
    };
  }

  /**
   * Mock workflow initiation (selfie, digilocker, etc.)
   */
  async initiateWorkflow(
    workflowType: string,
    applicationId: string
  ): Promise<{
    workflowRequestId: string;
    redirectUrl: string;
  }> {
    console.log('[DigioClient] Initiating workflow:', workflowType, 'for application:', applicationId);

    return {
      workflowRequestId: `WF_${workflowType}_${applicationId}_${Date.now()}`,
      redirectUrl: `https://mock-digio.in/workflow/${workflowType}/${applicationId}`,
    };
  }

  /**
   * Mock workflow status verification
   */
  async verifyWorkflow(workflowRequestId: string): Promise<{
    status: 'pending' | 'completed' | 'failed';
    data?: any;
  }> {
    console.log('[DigioClient] Verifying workflow:', workflowRequestId);

    return {
      status: 'completed',
      data: {
        verified: true,
      },
    };
  }
}
