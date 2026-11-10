import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseAuthConfigured } from "./supabase/env";
import { profileFromMetadata, type CustomerProfile } from "./customer-profile";
export { safeCustomerDestination } from "./customer-auth-utils";

export type CustomerIdentity = { id: string; email: string; name: string | null; profile: CustomerProfile };

export const getCustomer = cache(async (): Promise<CustomerIdentity | null> => {
  if (!isSupabaseAuthConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    const user = data.user;
    if (error || !user?.email || !user.email_confirmed_at) return null;
    const profile = profileFromMetadata(user.user_metadata);
    return { id: user.id, email: user.email, name: profile.name || null, profile };
  } catch {
    return null;
  }
});

export async function requireCustomer(next = "/account"): Promise<CustomerIdentity> {
  const customer = await getCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return customer;
}
