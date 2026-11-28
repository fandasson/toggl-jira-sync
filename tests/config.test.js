import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, renameSync } from 'fs';
import { join } from 'path';

describe('Configuration validation', () => {
  let originalEnv;
  const envPath = join(process.cwd(), '.env');
  const envBackupPath = join(process.cwd(), '.env.backup');

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };
    // Clear module cache to ensure fresh imports
    vi.resetModules();
    
    // Temporarily rename .env file if it exists
    if (existsSync(envPath)) {
      renameSync(envPath, envBackupPath);
    }
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
    vi.resetModules();
    
    // Restore .env file if it was renamed
    if (existsSync(envBackupPath)) {
      renameSync(envBackupPath, envPath);
    }
  });

  it('should throw error when required environment variables are missing', async () => {
    // Clear environment variables
    delete process.env.TOGGL_API;
    delete process.env.TOGGL_API_TOKEN;
    delete process.env.TOGGL_ORGANIZATION_ID;
    delete process.env.TOGGL_WORKSPACE_ID;
    delete process.env.TOGGL_PROJECT_ID;
    delete process.env.JIRA_API_TOKEN;
    delete process.env.JIRA_EMAIL;
    delete process.env.JIRA_DOMAIN;

    // Import after clearing env vars
    const { validateConfig } = await import('../src/config.js');

    expect(() => validateConfig()).toThrow('Missing required environment variables');
  });

  const setBaseEnv = () => {
    // Optional vars: base env is the default (unset → track, no org ID); focus tests set them
    delete process.env.TOGGL_API;
    delete process.env.TOGGL_ORGANIZATION_ID;

    process.env.TOGGL_API_TOKEN = 'test-toggl-token';
    process.env.TOGGL_WORKSPACE_ID = 'test-workspace';
    process.env.TOGGL_PROJECT_ID = 'test-project';
    process.env.JIRA_API_TOKEN = 'test-jira-token';
    process.env.JIRA_EMAIL = 'test@example.com';
    process.env.JIRA_DOMAIN = 'test.atlassian.net';
  };

  it('should not throw error when all required environment variables are set', async () => {
    setBaseEnv();

    // Import after setting env vars
    const { validateConfig } = await import('../src/config.js');

    expect(() => validateConfig()).not.toThrow();
  });

  it('should default TOGGL_API to track and not require an organization ID', async () => {
    setBaseEnv();

    const { config, validateConfig } = await import('../src/config.js');

    expect(config.toggl.api).toBe('track');
    expect(() => validateConfig()).not.toThrow();
  });

  it('should require TOGGL_ORGANIZATION_ID when TOGGL_API is focus', async () => {
    setBaseEnv();
    process.env.TOGGL_API = 'focus';

    const { validateConfig } = await import('../src/config.js');

    expect(() => validateConfig()).toThrow('TOGGL_ORGANIZATION_ID');
  });

  it('should accept focus when TOGGL_ORGANIZATION_ID is set', async () => {
    setBaseEnv();
    process.env.TOGGL_API = 'focus';
    process.env.TOGGL_ORGANIZATION_ID = 'test-organization';

    const { config, validateConfig } = await import('../src/config.js');

    expect(config.toggl.api).toBe('focus');
    expect(() => validateConfig()).not.toThrow();
  });

  it('should throw on an unsupported TOGGL_API value', async () => {
    setBaseEnv();
    process.env.TOGGL_API = 'v2';

    const { validateConfig } = await import('../src/config.js');

    expect(() => validateConfig()).toThrow('Invalid TOGGL_API value');
  });
});
