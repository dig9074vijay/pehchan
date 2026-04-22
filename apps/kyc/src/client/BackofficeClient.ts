import { Service } from 'typedi';

export enum LeadStatus {
  LEAD = 'Lead',
  OPEN = 'Open',
  REPLIED = 'Replied',
  OPPORTUNITY = 'Opportunity',
  QUOTATION = 'Quotation',
  LOST_QUOTATION = 'Lost Quotation',
  INTERESTED = 'Interested',
  CONVERTED = 'Converted',
  DO_NOT_CONTACT = 'Do Not Contact',
}

export interface CreateLeadRequest {
  namingSeries: string;
  status: LeadStatus;
  type: string; // 'Client' | 'Distributor' | 'Partner'
  company: string;
  firstName: string;
  lastName?: string;
  mobileNo: string;
  email?: string;
  source?: string;
}

export interface UpdateLeadRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  status?: LeadStatus;
  mobileNo?: string;
}

export interface LeadResponse {
  name: string; // Lead ID
  status: LeadStatus;
  firstName: string;
  lastName?: string;
  mobileNo: string;
  email?: string;
  company: string;
  createdAt?: string;
  modifiedAt?: string;
}

export interface CreateClientRequest {
  leadId: string;
  clientCode: string; // UCC (Unique Client Code)
  panNumber: string;
  dpId?: string;
  boId?: string;
  segments: string[];
}

export interface ClientResponse {
  clientCode: string;
  name: string;
  status: string;
  tradingEnabled: boolean;
  createdAt: string;
}

export interface BackofficeError {
  statusCode: number;
  errorMessage: string;
  details?: any;
}

@Service()
export class BackofficeClient {
  // @ts-ignore - Will be used in production implementation
  private readonly _baseUrl: string;
  // @ts-ignore - Will be used in production implementation
  private readonly _token: string;
  private readonly company: string;

  constructor() {
    this._baseUrl = process.env.BACKOFFICE_API_URL || 'https://backoffice.example.com/api';
    this._token = process.env.BACKOFFICE_API_TOKEN || 'mock_token';
    this.company = process.env.BACKOFFICE_COMPANY || 'TIQS';
  }

  /**
   * Create a new lead in backoffice/ERP
   * Based on Go service: ErpClient.CreateLead()
   */
  async createLead(request: CreateLeadRequest): Promise<LeadResponse | BackofficeError> {
    try {
      console.log('[BackofficeClient] Creating lead:', {
        mobile: request.mobileNo,
        firstName: request.firstName,
      });

      // TODO: Replace with actual HTTP client
      // Mock response for development
      const lead: LeadResponse = {
        name: `LEAD-${request.mobileNo}`,
        status: request.status,
        firstName: request.firstName,
        lastName: request.lastName,
        mobileNo: request.mobileNo,
        email: request.email,
        company: request.company,
        createdAt: new Date().toISOString(),
      };

      console.log('[BackofficeClient] Lead created:', lead.name);
      return lead;

      /*
      // Production implementation:
      const response = await fetch(`${this.baseUrl}/resource/Lead`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `token ${this.token}`,
        },
        body: JSON.stringify({
          naming_series: request.namingSeries,
          status: request.status,
          type: request.type,
          company: request.company,
          first_name: request.firstName,
          last_name: request.lastName,
          mobile_no: request.mobileNo,
          email_id: request.email,
          source: request.source || 'Online KYC',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          statusCode: response.status,
          errorMessage: error.message || 'Failed to create lead',
          details: error,
        };
      }

      const data = await response.json();
      return {
        name: data.data.name,
        status: data.data.status,
        firstName: data.data.first_name,
        lastName: data.data.last_name,
        mobileNo: data.data.mobile_no,
        email: data.data.email_id,
        company: data.data.company,
        createdAt: data.data.creation,
      };
      */
    } catch (error) {
      console.error('[BackofficeClient] Error creating lead:', error);
      return {
        statusCode: 500,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get lead by ID
   * Based on Go service: ErpClient.GetLeadById()
   */
  async getLeadById(leadId: string): Promise<LeadResponse | BackofficeError> {
    try {
      console.log('[BackofficeClient] Fetching lead:', leadId);

      // Mock response
      return {
        name: leadId,
        status: LeadStatus.LEAD,
        firstName: 'Mock',
        lastName: 'User',
        mobileNo: '9876543210',
        company: this.company,
      };

      /*
      // Production implementation:
      const response = await fetch(`${this.baseUrl}/resource/Lead/${leadId}`, {
        method: 'GET',
        headers: {
          'Authorization': `token ${this.token}`,
        },
      });

      if (!response.ok) {
        return {
          statusCode: response.status,
          errorMessage: `Lead not found: ${leadId}`,
        };
      }

      const data = await response.json();
      return {
        name: data.data.name,
        status: data.data.status,
        firstName: data.data.first_name,
        lastName: data.data.last_name,
        mobileNo: data.data.mobile_no,
        email: data.data.email_id,
        company: data.data.company,
      };
      */
    } catch (error) {
      console.error('[BackofficeClient] Error fetching lead:', error);
      return {
        statusCode: 500,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Update existing lead
   * Based on Go service: ErpClient.UpdateLead()
   */
  async updateLead(leadId: string, request: UpdateLeadRequest): Promise<LeadResponse | BackofficeError> {
    try {
      console.log('[BackofficeClient] Updating lead:', leadId, request);

      // Mock response
      return {
        name: leadId,
        status: request.status || LeadStatus.LEAD,
        firstName: request.firstName || 'Mock',
        lastName: request.lastName,
        mobileNo: request.mobileNo || '9876543210',
        email: request.email,
        company: this.company,
        modifiedAt: new Date().toISOString(),
      };

      /*
      // Production implementation:
      const response = await fetch(`${this.baseUrl}/resource/Lead/${leadId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `token ${this.token}`,
        },
        body: JSON.stringify({
          first_name: request.firstName,
          last_name: request.lastName,
          email_id: request.email,
          status: request.status,
          mobile_no: request.mobileNo,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          statusCode: response.status,
          errorMessage: error.message || 'Failed to update lead',
          details: error,
        };
      }

      const data = await response.json();
      return {
        name: data.data.name,
        status: data.data.status,
        firstName: data.data.first_name,
        lastName: data.data.last_name,
        mobileNo: data.data.mobile_no,
        email: data.data.email_id,
        company: data.data.company,
        modifiedAt: data.data.modified,
      };
      */
    } catch (error) {
      console.error('[BackofficeClient] Error updating lead:', error);
      return {
        statusCode: 500,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create client/trading account in backoffice
   * This is called after DP account creation and lead conversion
   */
  async createClient(request: CreateClientRequest): Promise<ClientResponse | BackofficeError> {
    try {
      console.log('[BackofficeClient] Creating client account:', {
        clientCode: request.clientCode,
        leadId: request.leadId,
      });

      // Mock response
      return {
        clientCode: request.clientCode,
        name: 'Mock Client',
        status: 'ACTIVE',
        tradingEnabled: true,
        createdAt: new Date().toISOString(),
      };

      /*
      // Production implementation:
      const response = await fetch(`${this.baseUrl}/resource/Client`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `token ${this.token}`,
        },
        body: JSON.stringify({
          client_code: request.clientCode,
          lead: request.leadId,
          pan_number: request.panNumber,
          dp_id: request.dpId,
          bo_id: request.boId,
          segments: request.segments,
          status: 'Active',
          company: this.company,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          statusCode: response.status,
          errorMessage: error.message || 'Failed to create client',
          details: error,
        };
      }

      const data = await response.json();
      return {
        clientCode: data.data.client_code,
        name: data.data.client_name,
        status: data.data.status,
        tradingEnabled: data.data.trading_enabled,
        createdAt: data.data.creation,
      };
      */
    } catch (error) {
      console.error('[BackofficeClient] Error creating client:', error);
      return {
        statusCode: 500,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get client by client code (UCC)
   */
  async getClientByCode(clientCode: string): Promise<ClientResponse | BackofficeError> {
    try {
      console.log('[BackofficeClient] Fetching client:', clientCode);

      // Mock response
      return {
        clientCode,
        name: 'Mock Client',
        status: 'ACTIVE',
        tradingEnabled: true,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[BackofficeClient] Error fetching client:', error);
      return {
        statusCode: 500,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Check if lead exists and is not in closed state
   */
  async isLeadOpen(mobileNo: string): Promise<boolean> {
    const leadId = `LEAD-${mobileNo}`;
    const response = await this.getLeadById(leadId);

    if ('statusCode' in response) {
      // Error response, lead doesn't exist or other error
      return response.statusCode === 404; // Can create new lead if not found
    }

    // Check if lead is in closed state
    const closedStatuses = [LeadStatus.LOST_QUOTATION, LeadStatus.CONVERTED, LeadStatus.DO_NOT_CONTACT];

    return !closedStatuses.includes(response.status);
  }
}
