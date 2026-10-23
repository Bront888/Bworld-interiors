import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseAuthConfigured } from "./supabase/env";
export { safeCustomerDestination } from "./customer-auth-utils";

export type CustomerIdentity = { id: string; email: string; name: string | null };

export const getCustomer = cache(async (): Promise<CustomerIdentity | null> => {
  if (!isSupabaseAuthConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    const user = data.user;
    if (error || !user?.email || !user.email_confirmed_at) return null;
    const name = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;
    return { id: user.id, email: user.email, name };
  } catch {
    return null;
  }
});

export async function requireCustomer(): Promise<CustomerIdentity> {
  const customer = await getCustomer();
  if (!customer) redirect("/account/login");
  return customer;
}
