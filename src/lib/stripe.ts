import Stripe from "stripe";

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-08-26.dahlia",
  });
}

let _stripe: Stripe | null = null;
export function getStripeClient() {
  if (!_stripe) _stripe = getStripe();
  return _stripe;
}

export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return (getStripeClient() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export const PLANS = {
  individual: {
    name: "Individual",
    monthlyPrice: 1000,
    yearlyPrice: 10800,
    monthlyPriceId: process.env.STRIPE_PRICE_INDIVIDUAL_MONTHLY || "",
    yearlyPriceId: process.env.STRIPE_PRICE_INDIVIDUAL_YEARLY || "",
  },
  organization: {
    name: "Organization",
    monthlyPrice: 5000,
    yearlyPrice: 54000,
    monthlyPriceId: process.env.STRIPE_PRICE_ORG_MONTHLY || "",
    yearlyPriceId: process.env.STRIPE_PRICE_ORG_YEARLY || "",
  },
  institution: {
    name: "Institution",
    monthlyPrice: 10000,
    yearlyPrice: 108000,
    monthlyPriceId: "",
    yearlyPriceId: "",
  },
} as const;

export type BillingInterval = "monthly" | "yearly";

export type PlanId = keyof typeof PLANS;

export async function getOrCreateCustomer(
  userId: string,
  email: string,
  name: string
): Promise<string> {
  const { query, exec } = await import("@/lib/db");

  const rows = await query<{ stripe_customer_id: string }>(
    "SELECT stripe_customer_id FROM users WHERE id = $1",
    [userId]
  );
  if (rows[0]?.stripe_customer_id) return rows[0].stripe_customer_id;

  const customer = await stripe.customers.create({
    email,
    name,
    metadata: { userId },
  });

  await exec("UPDATE users SET stripe_customer_id = $1 WHERE id = $2", [
    customer.id,
    userId,
  ]);

  return customer.id;
}

export async function getOrCreateOrgCustomer(
  orgId: string,
  adminEmail: string,
  orgName: string
): Promise<string> {
  const { queryOne, exec } = await import("@/lib/db");

  const org = await queryOne<{ stripe_customer_id: string }>(
    "SELECT stripe_customer_id FROM organizations WHERE id = $1",
    [orgId]
  );
  if (org?.stripe_customer_id) return org.stripe_customer_id;

  const customer = await stripe.customers.create({
    email: adminEmail,
    name: orgName,
    metadata: { organizationId: orgId },
  });

  await exec("UPDATE organizations SET stripe_customer_id = $1 WHERE id = $2", [
    customer.id,
    orgId,
  ]);

  return customer.id;
}
