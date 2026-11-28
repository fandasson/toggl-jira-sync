import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Try to load .env file from current working directory first (for npm-installed usage)
const cwdEnvPath = join(process.cwd(), '.env');
const localEnvPath = join(__dirname, '..', '.env');

if (existsSync(cwdEnvPath)) {
  dotenv.config({ path: cwdEnvPath });
} else if (existsSync(localEnvPath)) {
  // Fallback to local .env file (for development)
  dotenv.config({ path: localEnvPath });
} else {
  // No .env file found, will rely on environment variables
  dotenv.config();
}

export const SUPPORTED_TOGGL_APIS = ['track', 'focus'];
export const config = {
  toggl: {
    apiToken: process.env.TOGGL_API_TOKEN,
    organizationId: process.env.TOGGL_ORGANIZATION_ID,
    workspaceId: process.env.TOGGL_WORKSPACE_ID,
    projectId: process.env.TOGGL_PROJECT_ID,
    // Which Toggl product to talk to: 'track' (default) or 'focus'
    api: process.env.TOGGL_API || 'track'
  },
  jira: {
    apiToken: process.env.JIRA_API_TOKEN,
    email: process.env.JIRA_EMAIL,
    domain: process.env.JIRA_DOMAIN,
    get apiUrl() {
      return `https://${this.domain}/rest/api/3`;
    }
  }
};

export function validateConfig() {
  if (!SUPPORTED_TOGGL_APIS.includes(config.toggl.api)) {
    throw new Error(
      `Invalid TOGGL_API value "${config.toggl.api}". Supported values: ${SUPPORTED_TOGGL_APIS.join(', ')}.`
    );
  }

  const required = [
    { key: 'TOGGL_API_TOKEN', value: config.toggl.apiToken },
    ...(config.toggl.api === 'focus'
      ? [{ key: 'TOGGL_ORGANIZATION_ID', value: config.toggl.organizationId }]
      : []),
    { key: 'TOGGL_WORKSPACE_ID', value: config.toggl.workspaceId },
    { key: 'TOGGL_PROJECT_ID', value: config.toggl.projectId },
    { key: 'JIRA_API_TOKEN', value: config.jira.apiToken },
    { key: 'JIRA_EMAIL', value: config.jira.email },
    { key: 'JIRA_DOMAIN', value: config.jira.domain }
  ];

  const missing = required.filter(item => !item.value);
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.map(item => item.key).join(', ')}\n` +
      'Please check your .env file or set these environment variables.'
    );
  }
}