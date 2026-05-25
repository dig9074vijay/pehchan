import { Inject, Service } from 'typedi';
import { AuditEventStatus } from '../entity/AuditLog';
import { AuditLogRepository } from '../repository/AuditLogRepository';
import { RequestContextMeta } from '../interfaces/SessionModel';

interface AuditInput {
  userId?: string | null;
  event: string;
  status: AuditEventStatus;
  deviceId?: string | null;
  publicKeyId?: string | null;
  context?: RequestContextMeta;
  metadata?: Record<string, unknown>;
}

@Service()
export class AuditLogService {
  @Inject()
  private auditLogRepository!: AuditLogRepository;

  async record(input: AuditInput): Promise<void> {
    await this.auditLogRepository.create({
      userId: input.userId ?? null,
      event: input.event,
      status: input.status,
      deviceId: input.deviceId ?? input.context?.deviceID ?? null,
      publicKeyId: input.publicKeyId ?? null,
      ipAddress: input.context?.ipAddress ?? null,
      userAgent: input.context?.userAgent ?? null,
      metadata: input.metadata ?? null,
    });
  }
}
