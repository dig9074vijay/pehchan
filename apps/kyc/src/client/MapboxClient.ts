import { Service } from 'typedi';

@Service()
export class MapboxClient {
  /**
   * Mock reverse geocoding
   */
  async reverseGeocode(
    latitude: number,
    longitude: number
  ): Promise<{
    address: string;
    city: string;
    state: string;
    country: string;
    pincode?: string;
  }> {
    console.log('[MapboxClient] Reverse geocoding:', { latitude, longitude });

    return {
      address: '123 Main Street, Downtown',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      pincode: '400001',
    };
  }
}
