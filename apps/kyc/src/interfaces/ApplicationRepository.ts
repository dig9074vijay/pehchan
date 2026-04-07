import { Applications } from '../Entity/Applications';

export interface IApplicationRepository {
  findById(id: string): Promise<Applications | null>;
  findByPhone(phone: string): Promise<Applications | null>;
  findByUserId(userId: string): Promise<Applications | null>;
  findByPan(pan: string): Promise<Applications | null>;
  findByEmail(email: string): Promise<Applications | null>;
  create(application: Partial<Applications>): Promise<Applications>;
  update(id: string, application: Partial<Applications>): Promise<Applications | null>;
  save(application: Applications): Promise<Applications>;
  findIncompleteApplications(limit?: number): Promise<Applications[]>;
  findByCurrentStep(step: string): Promise<Applications[]>;
  softDelete(id: string): Promise<boolean>;
}
