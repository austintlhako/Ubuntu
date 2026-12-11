export const getJwtSecret = (): string =>
  process.env.JWT_SECRET ?? 'super-secret-ubuntu-capstone-jwt-key-2025';

export type DemoRoleKey = 'SELLER' | 'RUNNER_1' | 'RUNNER_2';

export const DEMO_USER_EMAILS: Record<DemoRoleKey, string> = {
  SELLER: 'seller@kasithreads.co.za',
  RUNNER_1: 'sipho@runners.co.za',
  RUNNER_2: 'lerato@runners.co.za',
};
