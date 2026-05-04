import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, DeleteDateColumn, Index } from 'typeorm';

@Entity('applications')
@Index(['userId'])
@Index(['phone'])
@Index(['email'])
@Index(['pan'])
@Index(['currentStep'])
@Index(['isApplicationCompleted'])
export class Applications {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string;

  @Column({ type: 'varchar', length: 15, nullable: false })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  pan: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string;

  @Column({ name: 'full_name', type: 'varchar', length: 255, nullable: true })
  fullName: string;

  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ name: 'father_name', type: 'varchar', length: 255, nullable: true })
  fatherName: string;

  @Column({ name: 'mother_name', type: 'varchar', length: 255, nullable: true })
  motherName: string;

  @Column({ name: 'spouse_name', type: 'varchar', length: 255, nullable: true })
  spouseName: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  gender: string;

  @Column({ name: 'marital_status', type: 'varchar', length: 50, nullable: true })
  maritalStatus: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  occupation: string;

  @Column({ name: 'current_step', type: 'varchar', length: 100, nullable: true })
  currentStep: string;

  @Column({ name: 'next_step', type: 'varchar', length: 100, nullable: true })
  nextStep: string;

  @Column({ name: 'income_segment', type: 'varchar', length: 50, nullable: true })
  incomeSegment: string;

  @Column({ name: 'trading_experience', type: 'varchar', length: 50, nullable: true })
  tradingExperience: string;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'" })
  segments: string[];

  @Column({ name: 'politically_exposed', type: 'boolean', default: false })
  politicallyExposed: boolean;

  @Column({ name: 'non_residential_indian', type: 'boolean', default: false })
  nonResidentialIndian: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string;

  @Column({ name: 'contract_note_preference', type: 'varchar', length: 50, nullable: true })
  contractNotePreference: string;

  @Column({ name: 'regulatory_actions', type: 'text', nullable: true })
  regulatoryActions: string;

  @Column({ name: 'settlement_time_frame', type: 'varchar', length: 50, nullable: true })
  settlementTimeFrame: string;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'" })
  accounts: any[];

  @Column({ name: 'current_aadhaar_address', type: 'jsonb', nullable: true })
  currentAadhaarAddress: any;

  @Column({ name: 'permanent_aadhaar_address', type: 'jsonb', nullable: true })
  permanentAadhaarAddress: any;

  @Column({ type: 'jsonb', nullable: true })
  location: any;

  @Column({ name: 'cvl_kra_data', type: 'jsonb', nullable: true })
  cvlKraData: any;

  @Column({ name: 'ckyc_data', type: 'jsonb', nullable: true })
  ckycData: any;

  @Column({ type: 'varchar', length: 50, nullable: true })
  category: string;

  @Column({ name: 'kra_fetch_status', type: 'varchar', length: 50, nullable: true })
  kraFetchStatus: string;

  @Column({ name: 'kra_update_status', type: 'varchar', length: 50, nullable: true })
  kraUpdateStatus: string;

  @Column({ name: 'kra_esign_required', type: 'boolean', default: false })
  kraEsignRequired: boolean;

  @Column({ name: 'is_pan_verified', type: 'boolean', default: false })
  isPanVerified: boolean;

  @Column({ name: 'is_email_verified', type: 'boolean', default: false })
  isEmailVerified: boolean;

  @Column({ name: 'is_bank_account_verified', type: 'boolean', default: false })
  isBankAccountVerified: boolean;

  @Column({ name: 'is_income_proof_verified', type: 'boolean', default: false })
  isIncomeProofVerified: boolean;

  @Column({ name: 'is_application_completed', type: 'boolean', default: false })
  isApplicationCompleted: boolean;

  @Column({ name: 'pan_verification_mode', type: 'varchar', length: 20, nullable: true })
  panVerificationMode: string;

  @Column({ name: 'income_proof_document_type', type: 'varchar', length: 50, nullable: true })
  incomeProofDocumentType: string;

  @Column({ name: 'account_verification_mode', type: 'varchar', length: 20, nullable: true })
  accountVerificationMode: string;

  @Column({ name: 'rejected_steps', type: 'jsonb', nullable: true, default: () => "'{}'" })
  rejectedSteps: any;

  @Column({ name: 'modified_steps', type: 'jsonb', nullable: true, default: () => "'{}'" })
  modifiedSteps: any;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @Column({ name: 'assigned_to', type: 'uuid', nullable: true })
  assignedTo: string;

  @Column({ name: 'referred_by', type: 'varchar', length: 255, nullable: true })
  referredBy: string;

  @Column({ name: 'e_sign_details', type: 'jsonb', nullable: true })
  eSignDetails: any;

  @Column({ name: 'e_sign_attempt', type: 'int', default: 0 })
  eSignAttempt: number;

  @Column({ name: 'bank_account_number', type: 'varchar', length: 50, nullable: true })
  bankAccountNumber: string;

  @Column({ name: 'bank_ifsc_code', type: 'varchar', length: 11, nullable: true })
  bankIfscCode: string;

  @Column({ name: 'bank_branch', type: 'varchar', length: 255, nullable: true })
  bankBranch: string;

  @Column({ name: 'bank_verification_attempts', type: 'int', default: 0 })
  bankVerificationAttempts: number;

  @Column({ name: 'rpd_id', type: 'varchar', length: 255, nullable: true })
  rpdId: string;

  @Column({ name: 'rpd_status', type: 'varchar', length: 50, nullable: true })
  rpdStatus: string;

  @Column({ name: 'rpd_upi_link', type: 'varchar', length: 500, nullable: true })
  rpdUpiLink: string;

  @Column({ name: 'rpd_created_at', type: 'timestamp', nullable: true })
  rpdCreatedAt: Date;

  @Column({ name: 'rpd_approved_at', type: 'timestamp', nullable: true })
  rpdApprovedAt: Date;

  @Column({ name: 'location_captured_at', type: 'timestamp', nullable: true })
  locationCapturedAt: Date;

  @Column({ name: 'ip_address', type: 'varchar', length: 50, nullable: true })
  ipAddress: string;

  @Column({ name: 'display_name', type: 'varchar', length: 255, nullable: true })
  displayName: string;

  @Column({ name: 'aadhaar_number', type: 'varchar', length: 4, nullable: true })
  aadhaarNumber: string;

  @Column({ name: 'signature_uploaded', type: 'boolean', default: false })
  signatureUploaded: boolean;

  @Column({ name: 'signature', type: 'text', nullable: true })
  signature: string;

  @Column({ name: 'face_match_score', type: 'decimal', precision: 5, scale: 2, nullable: true })
  faceMatchScore: number;

  @Column({ name: 'bank_name_match_score', type: 'decimal', precision: 5, scale: 2, nullable: true })
  bankNameMatchScore: number;

  /** Generic account aggregator consent ID — indexed for fast webhook lookups */
  @Column({ name: 'account_aggregator_consent_id', type: 'varchar', length: 255, nullable: true })
  @Index()
  accountAggregatorConsentId: string;

  /** Generic account aggregator data fetch / session ID — indexed for fast webhook lookups */
  @Column({ name: 'account_aggregator_fetch_id', type: 'varchar', length: 255, nullable: true })
  @Index()
  accountAggregatorFetchId: string;

  @Column({ name: 'account_aggregator_fetch_status', type: 'varchar', length: 50, nullable: true })
  accountAggregatorFetchStatus: string;

  @Column({ name: 'account_aggregator_failure_reason', type: 'text', nullable: true })
  accountAggregatorFailureReason: string;

  /** Full raw provider response — stored as JSON for audit and future parsing */
  @Column({ name: 'account_aggregator_metadata', type: 'jsonb', nullable: true })
  accountAggregatorMetadata: Record<string, unknown>;

  @Column({ name: 'e_signature_id', type: 'varchar', length: 255, nullable: true })
  eSignatureId: string;

  @Column({ name: 'e_signature_completed', type: 'boolean', default: false })
  eSignatureCompleted: boolean;

  @Column({ name: 'kra_signature_id', type: 'varchar', length: 255, nullable: true })
  kraSignatureId: string;

  @Column({ name: 'dp_id', type: 'varchar', length: 50, nullable: true })
  dpId: string;

  @Column({ name: 'e_stamp_id', type: 'varchar', length: 100, nullable: true })
  eStampId: string;

  @Column({ name: 'nominees', type: 'jsonb', nullable: true, default: () => "'[]'" })
  nominees: any[];

  @Column({ name: 'workflow_data', type: 'jsonb', nullable: true, default: () => "'{}'" })
  workflowData: any;

  // Additional fields for employee and admin operations
  @Column({ type: 'varchar', length: 50, nullable: true })
  ucc: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  exchange: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string;

  @Column({ name: 'rejection_comments', type: 'text', nullable: true })
  rejectionComments: string;

  @Column({ name: 'closure_date', type: 'timestamp', nullable: true })
  closureDate: Date;

  @Column({ name: 'closure_reason', type: 'text', nullable: true })
  closureReason: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  income: string;

  @Column({ name: 'kra_data', type: 'jsonb', nullable: true })
  kraData: string;

  @Column({ name: 'e_sign_attempts', type: 'integer', default: 0 })
  eSignAttempts: number;

  @Column({ name: 'income_proof_rekyc_date', type: 'timestamp', nullable: true })
  incomeProofReKYCDate: Date;

  @Column({ name: 'income_proof_rekyc_document', type: 'varchar', length: 500, nullable: true })
  incomeProofReKYCDocument: string;

  @Column({ name: 'income_no_change_consent', type: 'boolean', default: false })
  incomeNoChangeConsent: boolean;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt: Date;

  @Column({ name: 'e_signed_at', type: 'timestamp', nullable: true })
  eSignedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date;
}
