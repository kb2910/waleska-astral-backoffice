import api from './api';

export type IntegrationGroup = 'smtp' | 'google' | 'app';
export type IntegrationSource = 'database' | 'env' | 'default' | 'none';

export interface IntegrationSetting {
  key: string;
  group: IntegrationGroup;
  isSecret: boolean;
  hasValue: boolean;
  value: string;
  source: IntegrationSource;
}

export interface IntegrationTestResult {
  ok: boolean;
  message: string;
}

class IntegrationService {
  async getSettings(): Promise<IntegrationSetting[]> {
    const { data } = await api.get('/integrations/settings');
    return Array.isArray(data) ? data : [];
  }

  async saveSettings(settings: Record<string, string | null>): Promise<IntegrationSetting[]> {
    const { data } = await api.put('/integrations/settings', { settings });
    return Array.isArray(data) ? data : [];
  }

  async resetSetting(key: string): Promise<IntegrationSetting[]> {
    const { data } = await api.delete(`/integrations/settings/${encodeURIComponent(key)}`);
    return Array.isArray(data) ? data : [];
  }

  async testSmtp(): Promise<IntegrationTestResult> {
    const { data } = await api.post('/integrations/smtp/test');
    return data as IntegrationTestResult;
  }

  async testGoogle(): Promise<IntegrationTestResult> {
    const { data } = await api.post('/integrations/google/test');
    return data as IntegrationTestResult;
  }
}

export default new IntegrationService();
