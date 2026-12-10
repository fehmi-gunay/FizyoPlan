import { describe, expect, it } from 'vitest';
import {
  deleteAccountBody,
  examples,
  getMyDataResponse,
  getProfileResponse,
  updateProfileBody,
  updateProfileResponse,
} from '../../src/profile/contract.js';

// docs/api/profile.md (ST-1, ST-3), KAPSAM § 6 and K-22: names 1-50 characters; the password is required to delete.

describe('profile contract', () => {
  it('parses every example with its response schema', () => {
    expect(getProfileResponse.safeParse(examples.getProfile).success).toBe(true);
    expect(getProfileResponse.safeParse(examples.getProfileNoSurvey).success).toBe(true);
    expect(updateProfileBody.safeParse(examples.updateProfileBody).success).toBe(true);
    expect(updateProfileResponse.safeParse(examples.updateProfile).success).toBe(true);
    expect(getMyDataResponse.safeParse(examples.getMyData).success).toBe(true);
  });

  it('rejects an empty, blank or too long name and a missing field', () => {
    expect(updateProfileBody.safeParse({ firstName: '', lastName: 'Yılmaz' }).success).toBe(false);
    expect(updateProfileBody.safeParse({ firstName: '   ', lastName: 'Yılmaz' }).success).toBe(false);
    expect(updateProfileBody.safeParse({ firstName: 'Ayşe', lastName: 'x'.repeat(51) }).success).toBe(false);
    expect(updateProfileBody.safeParse({ firstName: 'Ayşe' }).success).toBe(false);
    expect(updateProfileBody.safeParse({ firstName: 'x'.repeat(50), lastName: 'Yılmaz' }).success).toBe(true);
  });

  it('drops email, birth date, role and user id from the body (K-2)', () => {
    const parsed = updateProfileBody.parse({
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
      email: 'baska@ornek.com',
      birthDate: '1980-01-01',
      role: 'admin',
      userId: 9,
    });
    expect(parsed).toEqual({ firstName: 'Ayşe', lastName: 'Yılmaz' });
  });

  it('needs the password to delete the account', () => {
    expect(deleteAccountBody.safeParse({}).success).toBe(false);
    expect(deleteAccountBody.safeParse({ password: '' }).success).toBe(false);
  });

  it('carries no SUS score in the data view (K-21)', () => {
    expect(JSON.stringify(examples.getMyData)).not.toMatch(/score|puan/i);
  });

  it('marks a never-started plan as not viewable', () => {
    const plans = getMyDataResponse.parse(examples.getMyData).plans;
    expect(plans.find((plan) => plan.startDate === null)?.viewable).toBe(false);
  });
});
