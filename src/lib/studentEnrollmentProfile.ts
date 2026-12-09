export interface MinimalStudentProfile {
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  email: string | null;
}

export function enrollmentProfileComplete(
  profile: MinimalStudentProfile | null,
  emailFallback?: string | null,
): boolean {
  if (!profile) return false;
  const filled = (value: string | null | undefined) => Boolean(value && value.trim());
  return (
    filled(profile.first_name) &&
    filled(profile.last_name) &&
    filled(profile.phone_number) &&
    filled(profile.email || emailFallback)
  );
}