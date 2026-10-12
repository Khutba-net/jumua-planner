import { NextRequest, NextResponse } from "next/server";
import { queryOne, exec, cuid, withTransaction } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/admin";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePlatformAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { action, days = 30 } = await req.json();

  if (action !== "grant_demo") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const user = await queryOne<{ id: string; email: string; account_type: string; organization_id: string | null }>(
    "SELECT id, email, account_type, organization_id FROM users WHERE id = $1",
    [id]
  );
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const existingSub = await queryOne<{ id: string }>(
    "SELECT id FROM subscriptions WHERE user_id = $1 AND organization_id IS NULL AND status IN ('active', 'trialing') LIMIT 1",
    [id]
  );
  if (existingSub) {
    return NextResponse.json({ error: "User already has an active subscription" }, { status: 400 });
  }

  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + days);

  await exec(
    `INSERT INTO subscriptions (id, user_id, stripe_subscription_id, plan, status, current_period_start, current_period_end, trial_end, cancel_at_period_end)
     VALUES ($1, $2, $3, $4, 'trialing', NOW(), $5, $5, 0)`,
    [cuid(), id, `demo_${id}`, user.account_type || "individual", trialEnd.toISOString()]
  );

  logger.info("Admin: granted demo access", { userId: id, email: user.email, days });

  return NextResponse.json({ ok: true, trialEnd: trialEnd.toISOString() });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePlatformAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const user = await queryOne<{ id: string; email: string; is_platform_admin: number; organization_id: string | null; role: string }>(
    "SELECT id, email, is_platform_admin, organization_id, role FROM users WHERE id = $1",
    [id]
  );
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.is_platform_admin) {
    return NextResponse.json({ error: "Cannot delete a platform admin" }, { status: 400 });
  }

  await withTransaction(async (client) => {
    await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
    await client.query("DELETE FROM email_verification_tokens WHERE user_id = $1", [id]);
    await client.query("DELETE FROM password_reset_tokens WHERE user_id = $1", [id]);
    await client.query("DELETE FROM friday_assignments WHERE member_id IN (SELECT id FROM org_members WHERE user_id = $1)", [id]);
    await client.query("DELETE FROM org_members WHERE user_id = $1", [id]);
    await client.query("UPDATE mosques SET admin_user_id = NULL WHERE admin_user_id = $1", [id]);
    await client.query("DELETE FROM notifications WHERE user_id = $1", [id]);
    await client.query("DELETE FROM references_ WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [id]);
    await client.query("DELETE FROM feedback WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [id]);
    await client.query("UPDATE sermons SET sub_topic_id = NULL WHERE author_id = $1", [id]);
    await client.query("DELETE FROM sermons WHERE author_id = $1", [id]);
    await client.query("DELETE FROM sub_topics WHERE theme_id IN (SELECT id FROM themes WHERE owner_id = $1)", [id]);
    await client.query("DELETE FROM themes WHERE owner_id = $1", [id]);
    await client.query("DELETE FROM user_settings WHERE user_id = $1", [id]);
    await client.query("DELETE FROM subscriptions WHERE user_id = $1 AND organization_id IS NULL", [id]);

    if (user.role === "admin" && user.organization_id) {
      const remainingMembers = await client.query(
        "SELECT id FROM org_members WHERE organization_id = $1 LIMIT 1",
        [user.organization_id]
      );
      if (remainingMembers.rows.length === 0) {
        await client.query("DELETE FROM friday_assignments WHERE organization_id = $1", [user.organization_id]);
        await client.query("DELETE FROM mosques WHERE organization_id = $1", [user.organization_id]);
        await client.query("DELETE FROM subscriptions WHERE organization_id = $1", [user.organization_id]);
        await client.query("DELETE FROM organizations WHERE id = $1", [user.organization_id]);
      }
    }

    await client.query("DELETE FROM users WHERE id = $1", [id]);
  });

  logger.info("Admin: deleted user", { id, email: user.email });

  return NextResponse.json({ ok: true });
}
