import { describe, it, expect } from '@jest/globals';
import { NextRequest } from 'next/server';
import { GET, POST, PUT, DELETE } from '../app/api/employees/route';

// Mock NextRequest for testing
const mockRequest = (body: any) => {
  return {
    json: async () => body,
  } as unknown as NextRequest;
};

describe('Employee API Route', () => {
  it('should return error for missing username on PUT', async () => {
    const response = await PUT(mockRequest({ updates: { fullName: 'Test User' } }));
    const data = await response.json();
    expect(data.error).toBe('Username is required');
  });

  it('should return error for empty updates on PUT', async () => {
    const response = await PUT(mockRequest({ username: 'test', updates: {} }));
    const data = await response.json();
    expect(data.error).toBe('Updates object is required and cannot be empty.');
  });

  it('should return error for invalid update fields', async () => {
    const response = await PUT(mockRequest({ username: 'test', updates: { invalidField: 'value' } }));
    const data = await response.json();
    expect(data.error).toMatch(/Invalid update fields/);
  });
});

describe('Settings API Route', () => {
  it('should return error for empty settings update', async () => {
    const { PUT } = require('../app/api/settings/route');
    const response = await PUT(mockRequest({}));
    const data = await response.json();
    expect(data.error).toBe('Settings object is required and cannot be empty.');
  });

  it('should return error for invalid settings fields', async () => {
    const { PUT } = require('../app/api/settings/route');
    const response = await PUT(mockRequest({ invalidField: true }));
    const data = await response.json();
    expect(data.error).toMatch(/Invalid settings fields/);
  });
});
