const axios = require('axios');
require('dotenv').config();

class SalesforceClient {
  constructor() {
    this.instanceUrl = process.env.SF_INSTANCE_URL;
    this.accessToken = null;
  }

  async authenticate() {
    if (!this.instanceUrl) {
      throw new Error('[FALLBACK] SF_INSTANCE_URL not configured — Salesforce unavailable');
    }
    try {
      this.accessToken = process.env.SF_TOKEN || 'mock-token';
    } catch (error) {
      console.error('Salesforce authentication failed:', error);
      throw new Error('Failed to authenticate with Salesforce');
    }
  }

  async getHeaders() {
    if (!this.accessToken) {
      await this.authenticate();
    }
    return {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json'
    };
  }

  async query(soql) {
    if (!this.instanceUrl) {
      throw new Error('[FALLBACK] SF_INSTANCE_URL not configured — Salesforce unavailable');
    }
    const headers = await this.getHeaders();
    const response = await axios.get(`${this.instanceUrl}/services/data/v58.0/query`, {
      params: { q: soql },
      headers
    });
    return response.data.records;
  }

  async create(objectName, fields) {
    if (!this.instanceUrl) {
      throw new Error('[FALLBACK] SF_INSTANCE_URL not configured — Salesforce unavailable');
    }
    const headers = await this.getHeaders();
    const response = await axios.post(
      `${this.instanceUrl}/services/data/v58.0/sobjects/${objectName}`,
      fields,
      { headers }
    );
    return response.data;
  }

  async update(objectName, id, fields) {
    if (!this.instanceUrl) {
      throw new Error('[FALLBACK] SF_INSTANCE_URL not configured — Salesforce unavailable');
    }
    const headers = await this.getHeaders();
    const response = await axios.patch(
      `${this.instanceUrl}/services/data/v58.0/sobjects/${objectName}/${id}`,
      fields,
      { headers }
    );
    return response.data;
  }
}

module.exports = new SalesforceClient();
