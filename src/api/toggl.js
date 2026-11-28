import axios from 'axios';
import dayjs from 'dayjs';
import { config } from '../config.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
// One entry per supported Toggl product: how to build the HTTP client and how to fetch raw entries.
const APIS = {
  track: {
    createClient: () => axios.create({
      baseURL: 'https://api.track.toggl.com/api/v9',
      auth: {
        username: config.toggl.apiToken,
        password: 'api_token'
      },
      headers: JSON_HEADERS
    }),
    getTimeEntries: async ({ client, startDate, endDate }) => {
      const { data } = await client.get('/me/time_entries', {
        params: { start_date: startDate, end_date: endDate }
      });

      return data;
    }
  },
  focus: {
    createClient: () => axios.create({
      baseURL: `https://focus.toggl.com/api/organizations/${config.toggl.organizationId}/workspaces/${config.toggl.workspaceId}`,
      headers: {
        ...JSON_HEADERS,
        'Authorization': `Bearer ${config.toggl.apiToken}`
      }
    }),
    getTimeEntries: async ({ client, startDate, endDate }) => {
      // With focus API, include_taskless default is false
      const { data } = await client.get('/time-entries', {
        params: { date_from: startDate, date_to: endDate, include_taskless: true }
      });

      return data.data;
    }
  }
};

const matchesConfiguredFilters = (entry) => {
  const matchesWorkspace = !config.toggl.workspaceId ||
      entry.workspace_id === parseInt(config.toggl.workspaceId);
  const matchesProject = !config.toggl.projectId ||
      entry.project_id === parseInt(config.toggl.projectId);

  return matchesWorkspace && matchesProject;
};
const toTimeEntry = (entry) => {
  return {
    id: entry.id,
    description: entry.description || '',
    duration: entry.duration,
    start: entry.start,
    stop: entry.stop,
    projectId: entry.project_id,
    workspaceId: entry.workspace_id
  }
};

export class TogglClient {
  constructor() {
    this.api = APIS[config.toggl.api];
    if (!this.api) {
      throw new Error(`Unsupported TOGGL_API "${config.toggl.api}". Use one of: ${Object.keys(APIS).join(', ')}`);
    }

    this.client = this.api.createClient();
  }

  async getTimeEntries(from, to) {
    try {
      const startDate = dayjs(from).format('YYYY-MM-DDTHH:mm:ss') + 'Z';
      const endDate = dayjs(to).endOf('day').format('YYYY-MM-DDTHH:mm:ss') + 'Z';
      const response = await this.api.getTimeEntries(this.client, startDate, endDate);

      return response.filter(matchesConfiguredFilters).map(toTimeEntry);
    } catch (error) {
      if (error.response) {
        throw new Error(`Toggl API error: ${error.response.status} - ${error.response.data?.message || error.response.statusText}`);
      }
      throw error;
    }
  }
}
