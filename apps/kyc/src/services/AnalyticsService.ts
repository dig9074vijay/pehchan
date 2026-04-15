import { Service } from 'typedi';

@Service()
export class AnalyticsService {
  async getApplicationSummary(_employeeId: string, filters: any): Promise<any> {
    try {
      // In production, query database with date filters
      // This is mock data for demonstration

      const summary = {
        total: 1000,
        verified: 450,
        pending: 350,
        rejected: 200,
        conversionRate: 0.45,
        avgCompletionTime: '2.5 days',
        byStep: {
          mobile_verification: 1000,
          email_verification: 950,
          pan_verification: 850,
          aadhaar_verification: 750,
          personal_details: 700,
          bank_details: 650,
          income_proof: 550,
          e_sign_documents: 500,
          e_sign_completed: 450,
          verification_pending: 350,
          onboarding_completed: 450,
        },
        byStatus: {
          in_progress: 350,
          completed: 450,
          rejected: 200,
        },
        byDate: [
          { date: '2026-04-01', count: 45 },
          { date: '2026-04-02', count: 52 },
          { date: '2026-04-03', count: 48 },
          { date: '2026-04-04', count: 55 },
          { date: '2026-04-05', count: 60 },
          { date: '2026-04-06', count: 50 },
          { date: '2026-04-07', count: 58 },
        ],
        employeePerformance: [
          { name: 'Jane Smith', processed: 120, avgTime: '2.1 days' },
          { name: 'John Doe', processed: 95, avgTime: '2.8 days' },
        ],
        rejectionReasons: [
          { reason: 'Blurred PAN image', count: 80 },
          { reason: 'Name mismatch', count: 45 },
          { reason: 'Incomplete documents', count: 35 },
          { reason: 'Invalid bank details', count: 40 },
        ],
      };

      return {
        success: true,
        message: 'Application summary fetched',
        data: {
          summary,
          filters,
        },
      };
    } catch (error) {
      console.error('[AnalyticsService] Get application summary error:', error);
      return { success: false, message: 'Failed to fetch application summary' };
    }
  }
}
