export const DEFAULT_COMPANY_NAME = 'My Business';

export function isDefaultCompanyName(value?: string | null) {
  return (value?.trim().toLowerCase() ?? '') === DEFAULT_COMPANY_NAME.toLowerCase();
}
