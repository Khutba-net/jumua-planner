import { NextRequest, NextResponse } from "next/server";
import { queryOne, query, withTransaction } from "@/lib/db";
import { getUserId, AuthError } from "@/lib/auth";
import { sendAccountDeleted } from "@/lib/email";
import { logger } from "@/lib/logger";
import { getUserMemberships } from "@/lib/org-context";

export const dynamic = "force-dynamic";

type Scope = "all" | "personal" | "org";

export async function DELETE(req: NextRequest) {
  let userId: string;
  try { userId = await getUserId({ skipSubscriptionCheck: true }); } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: (e as AuthError).status });
    throw e;
  }

  let scope: Scope = "all";
  let orgIdToDelete: string | null = null;
  try {
    const body = await req.json();
    if (body.scope === "personal" || body.scope === "org") scope = body.scope;
    if (body.orgId) orgIdToDelete = body.orgId;
  } catch {
    // no body — default to "all"
  }

  const user = await queryOne<{ id: string; email: string; name: string; role: string; organization_id: string | null }>(
    "SELECT id, email, name, role, organization_id FROM users WHERE id = $1", [userId]
  );
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const memberships = await getUserMemberships(userId);

  if (scope === "org") {
    const targetOrgId = orgIdToDelete || user.organization_id;
    if (!targetOrgId) {
      return NextResponse.json({ error: "No organization to delete" }, { status: 400 });
    }

    const membership = memberships.find(m => m.orgId === targetOrgId);
    if (!membership || membership.role !== "admin") {
      return NextResponse.json({ error: "Only org admins can delete the organization" }, { status: 403 });
    }

    const otherAdmins = await queryOne(
      "SELECT om.id FROM org_members om WHERE om.organization_id = $1 AND om.role = 'admin' AND om.user_id != $2 LIMIT 1",
      [targetOrgId, userId]
    );
    const activeMembers = await query<{ user_id: string }>(
      "SELECT user_id FROM org_members WHERE organization_id = $1 AND status = 'active' AND user_id != $2",
      [targetOrgId, userId]
    );

    if (!otherAdmins && activeMembers.length > 0) {
      return NextResponse.json(
        { error: "You are the only admin. Transfer admin role to another member before deleting the organization." },
        { status: 400 }
      );
    }

    await withTransaction(async (client) => {
      await client.query("DELETE FROM friday_assignments WHERE organization_id = $1", [targetOrgId]);
      await client.query(
        "DELETE FROM friday_assignments WHERE member_id IN (SELECT id FROM org_members WHERE organization_id = $1)",
        [targetOrgId]
      );
      await client.query("DELETE FROM org_members WHERE organization_id = $1", [targetOrgId]);
      await client.query("DELETE FROM mosques WHERE organization_id = $1", [targetOrgId]);
      await client.query("DELETE FROM subscriptions WHERE organization_id = $1", [targetOrgId]);
      await client.query("DELETE FROM organizations WHERE id = $1", [targetOrgId]);

      // Reset users who had this as their active org
      await client.query(
        "UPDATE users SET organization_id = NULL, role = 'khatib', account_type = 'individual', updated_at = NOW() WHERE organization_id = $1",
        [targetOrgId]
      );
    });

    logger.info("Organization deleted", { userId, orgId: targetOrgId });
    return NextResponse.json({ ok: true, redirect: "/settings?tab=account" });
  }

  if (scope === "personal") {
    if (memberships.length === 0) {
      return NextResponse.json({ error: "Use full account deletion when you have no organizations" }, { status: 400 });
    }

    await withTransaction(async (client) => {
      // Delete personal data only (sermons, themes, individual subscription)
      await client.query("DELETE FROM references_ WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [userId]);
      await client.query("DELETE FROM feedback WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [userId]);
      await client.query("UPDATE sermons SET sub_topic_id = NULL WHERE author_id = $1", [userId]);
      await client.query("DELETE FROM sermons WHERE author_id = $1", [userId]);
      await client.query("DELETE FROM sub_topics WHERE theme_id IN (SELECT id FROM themes WHERE owner_id = $1)", [userId]);
      await client.query("DELETE FROM themes WHERE owner_id = $1", [userId]);
      await client.query("DELETE FROM subscriptions WHERE user_id = $1 AND organization_id IS NULL", [userId]);
      await client.query("DELETE FROM user_settings WHERE user_id = $1", [userId]);

      // Switch user to org-only mode
      const firstOrg = memberships[0];
      await client.query(
        "UPDATE users SET account_type = $1, organization_id = $2, role = $3, updated_at = NOW() WHERE id = $4",
        [firstOrg.orgType || "organization", firstOrg.orgId, firstOrg.role, userId]
      );
    });

    logger.info("Personal account data deleted, kept org memberships", { userId });
    return NextResponse.json({ ok: true, redirect: "/settings?tab=account" });
  }

  // scope === "all" — delete everything
  if (user.role === "admin" && user.organization_id) {
    const otherAdmins = await queryOne(
      "SELECT om.id FROM org_members om WHERE om.organization_id = $1 AND om.role = 'admin' AND om.user_id != $2 LIMIT 1",
      [user.organization_id, userId]
    );
    if (!otherAdmins) {
      const activeMembers = await queryOne(
        "SELECT id FROM org_members WHERE organization_id = $1 AND status = 'active' AND user_id != $2 LIMIT 1",
        [user.organization_id, userId]
      );
      if (activeMembers) {
        return NextResponse.json(
          { error: "You are the only admin of this organization. Transfer admin role to another member before deleting your account." },
          { status: 400 }
        );
      }
    }
  }

  const userEmail = user.email;
  const userName = user.name;

  await withTransaction(async (client) => {
    await client.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM email_verification_tokens WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM password_reset_tokens WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM friday_assignments WHERE member_id IN (SELECT id FROM org_members WHERE user_id = $1)", [userId]);
    await client.query("DELETE FROM org_members WHERE user_id = $1", [userId]);
    await client.query("UPDATE mosques SET admin_user_id = NULL WHERE admin_user_id = $1", [userId]);
    await client.query("DELETE FROM notifications WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM references_ WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [userId]);
    await client.query("DELETE FROM feedback WHERE sermon_id IN (SELECT id FROM sermons WHERE author_id = $1)", [userId]);
    await client.query("UPDATE sermons SET sub_topic_id = NULL WHERE author_id = $1", [userId]);
    await client.query("DELETE FROM sermons WHERE author_id = $1", [userId]);
    await client.query("DELETE FROM sub_topics WHERE theme_id IN (SELECT id FROM themes WHERE owner_id = $1)", [userId]);
    await client.query("DELETE FROM themes WHERE owner_id = $1", [userId]);
    await client.query("DELETE FROM user_settings WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM subscriptions WHERE user_id = $1 AND organization_id IS NULL", [userId]);

    // Clean up orgs where user is the sole admin with no other members
    for (const m of memberships) {
      if (m.role === "admin") {
        const remaining = await client.query(
          "SELECT id FROM org_members WHERE organization_id = $1 AND user_id != $2 LIMIT 1",
          [m.orgId, userId]
        );
        if (remaining.rows.length === 0) {
          await client.query("DELETE FROM friday_assignments WHERE organization_id = $1", [m.orgId]);
          await client.query("DELETE FROM mosques WHERE organization_id = $1", [m.orgId]);
          await client.query("DELETE FROM subscriptions WHERE organization_id = $1", [m.orgId]);
          await client.query("DELETE FROM organizations WHERE id = $1", [m.orgId]);
        }
      }
    }

    await client.query("DELETE FROM users WHERE id = $1", [userId]);
  });

  if (process.env.RESEND_API_KEY) {
    await sendAccountDeleted(userEmail, userName).catch((err) =>
      logger.error("Failed to send account deleted email", { error: String(err) })
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("session", "", { path: "/", maxAge: 0 });
  res.cookies.set("user_id", "", { path: "/", maxAge: 0 });
  return res;
}
