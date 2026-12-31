import api from './api';

export interface CountryOption {
  code: string;
  name: string;
}

class LocationService {
  async getCountries() {
    const { data } = await api.get<CountryOption[]>('/public/locations/countries');
    return data;
  }

  async getCities(countryCode: string) {
    const { data } = await api.get<string[]>(
      `/public/locations/countries/${encodeURIComponent(countryCode)}/cities`,
    );
    return data;
  }
}

export default new LocationService();
