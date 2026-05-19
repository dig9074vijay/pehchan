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

  async getApplicationByUserId(userId: string): Promise<Applications | null> {
    return await this.applicationRepository.findByUserId(userId);
  }

  async createApplication(data: Partial<Applications>): Promise<Applications> {
    return await this.applicationRepository.create(data);
  }

  async updateApplication(id: string, data: Partial<Applications>): Promise<Applications | null> {
    return await this.applicationRepository.update(id, data);
  }

  async getOrCreateApplication(phone: string): Promise<{ application: Applications; isNew: boolean }> {
    let application = await this.applicationRepository.findByPhone(phone);
    let isNew = false;

    if (!application) {
      application = await this.applicationRepository.create({
        phone,
        currentStep: 'email_verification',
        nextStep: 'email_verification',
      });
      isNew = true;
    }

    return { application, isNew };
  }

  async getOrCreateApplicationByUserId(userId: string, phone: string): Promise<{ application: Applications; isNew: boolean }> {
    let application = await this.applicationRepository.findByUserId(userId);
    let isNew = false;

    if (!application) {
      application = await this.applicationRepository.create({
        userId,
        phone,
        currentStep: 'email_verification',
        nextStep: 'email_verification',
      });
      isNew = true;
    }

    return { application, isNew };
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
  async findByAccountAggregatorConsentId(consentId: string): Promise<Applications | null> {
    return await this.applicationRepository.findByField('aggregatorConsentId', consentId);
  }

  async findByAccountAggregatorFetchId(fetchId: string): Promise<Applications | null> {
    return await this.applicationRepository.findByField('aggregatorFetchId', fetchId);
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
