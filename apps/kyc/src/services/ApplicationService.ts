import { Service } from 'typedi';
import { Applications } from '../Entity/Applications';
import { ApplicationRepository } from '../repository/ApplicationRepository';

@Service()
export class ApplicationService {
  constructor(private applicationRepository: ApplicationRepository) {}

  async getApplicationById(id: string): Promise<Applications | null> {
    return await this.applicationRepository.findById(id);
  }

  async getApplicationByPhone(phone: string): Promise<Applications | null> {
    return await this.applicationRepository.findByPhone(phone);
  }

  async getApplicationByEmail(email: string): Promise<Applications | null> {
    return await this.applicationRepository.findByEmail(email);
  }

  async getApplicationByPan(pan: string): Promise<Applications | null> {
    return await this.applicationRepository.findByPan(pan);
  }

  async createApplication(data: Partial<Applications>): Promise<Applications> {
    return await this.applicationRepository.create(data);
  }

  async updateApplication(id: string, data: Partial<Applications>): Promise<Applications | null> {
    return await this.applicationRepository.update(id, data);
  }

  async getOrCreateApplication(phone: string): Promise<Applications> {
    let application = await this.applicationRepository.findByPhone(phone);

    if (!application) {
      application = await this.applicationRepository.create({
        phone,
      });
    }

    return application;
  }

  async markStepComplete(id: string, currentStep: string, nextStep?: string): Promise<Applications | null> {
    return await this.applicationRepository.update(id, {
      currentStep,
      nextStep,
    });
  }

  async completeApplication(id: string): Promise<Applications | null> {
    return await this.applicationRepository.update(id, {
      isApplicationCompleted: true,
      verifiedAt: new Date(),
    });
  }

  async deleteApplication(id: string): Promise<boolean> {
    return await this.applicationRepository.softDelete(id);
  }

  // Helper methods for webhook/internal lookups
  async findBySetuConsentId(consentId: string): Promise<Applications | null> {
    // In production, add index on setuConsentId column
    return await this.applicationRepository.findByField('setuConsentId', consentId);
  }

  async findBySetuDataFetchId(sessionId: string): Promise<Applications | null> {
    return await this.applicationRepository.findByField('setuDataFetchId', sessionId);
  }

  async findByRPDId(rpdId: string): Promise<Applications | null> {
    return await this.applicationRepository.findByField('rpdId', rpdId);
  }

  async findByPAN(pan: string): Promise<Applications | null> {
    return await this.applicationRepository.findByPan(pan);
  }

  async findByMobile(mobile: string): Promise<Applications | null> {
    return await this.applicationRepository.findByPhone(mobile);
  }
}
