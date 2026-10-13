"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";

interface UserData {
  id: string;
  name: string;
  email: string;
  account_type: string;
  role: string;
  organization_id: string | null;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
}

interface SettingsData {
  user_id: string;
  default_language: string;
  theme_mode: string;
  editor_font_size: number;
  email_assigned: number;
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-line/40 ${className}`} />;
}

function SettingsSkeleton() {
  return (
    <div className="flex h-full">
      <div className="hidden md:block w-56 border-r border-line p-4 shrink-0">
        <Skeleton className="h-8 w-28 mb-6" />
        <Skeleton className="h-px w-full mb-4" />
        <Skeleton className="h-4 w-16 mb-4" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-2xl">
        <Skeleton className="h-7 w-32 mb-2" />
        <Skeleton className="h-4 w-48 mb-8" />
        <div className="flex items-center gap-5 mb-8">
          <Skeleton className="w-20 h-20" />
          <div>
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <Skeleton className="h-3 w-20 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div>
            <Skeleton className="h-3 w-14 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div>
            <Skeleton className="h-3 w-24 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
        <Skeleton className="h-10 w-32 mt-6" />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { t, isAr } = useI18n();


  const allNavSections = [
    { id: "profile", label: t("settings.profile"), icon: "person" },
    { id: "sermon", label: t("settings.sermonDefaults"), icon: "edit_note" },
    { id: "notifications", label: t("settings.notifications"), icon: "notifications" },
    { id: "appearance", label: t("settings.appearance"), icon: "palette" },
    { id: "subscription", label: t("settings.subscription"), icon: "credit_card" },
    { id: "organization", label: t("settings.organization"), icon: "groups" },
    { id: "account", label: t("settings.account"), icon: "manage_accounts" },
  ];

  const [user, setUser] = useState<UserData | null>(null);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [activeSection, setActiveSection] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);


  const [emailAssigned, setEmailAssigned] = useState(true);

  const [themeMode, setThemeMode] = useState("light");
  const [editorFontSize, setEditorFontSize] = useState("16");

  const [masjidName, setMasjidName] = useState("");
  const [masjidCity, setMasjidCity] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [effectiveAccountType, setEffectiveAccountType] = useState<string>("individual");
  const [orgContext, setOrgContext] = useState<{ orgId: string; orgName: string; orgType: string; role: string } | null>(null);
  const [myOrgs, setMyOrgs] = useState<{ org_id: string; org_name: string; role: string; active: boolean }[]>([]);
  const [switchingOrg, setSwitchingOrg] = useState<string | null>(null);

  const [subscription, setSubscription] = useState<{
    plan: string;
    status: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd?: boolean;
    trialEnd: string | null;
    isOrgManaged?: boolean;
    orgName?: string | null;
    institutionDetails?: {
      customPriceCents: number | null;
      maxMosques: number | null;
      maxKhatibs: number | null;
      billingStatus: string | null;
      hasStripeAccount: boolean;
    };
  } | null>(null);
  const [subLoading, setSubLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [billingInterval, setBillingInterval] = useState<"monthly" | "yearly">("monthly");
  const [portalLoading, setPortalLoading] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", orgName: "", mosqueCount: "", message: "" });
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) setActiveSection(tab);
  }, []);

  useEffect(() => {
    if (user && activeSection === "subscription") {
      if (orgContext && orgContext.role !== "admin") {
        setActiveSection("profile");
      }
    }
  }, [user, activeSection, orgContext]);

  useEffect(() => {
    fetch("/api/stripe/subscription")
      .then((r) => r.ok ? r.json() : { subscription: null })
      .then((d) => setSubscription(d.subscription))
      .catch(() => {})
      .finally(() => setSubLoading(false));
  }, []);

  async function handleCheckout(plan: string) {
    setCheckoutLoading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, billing: billingInterval }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else showToast(data.error || "Failed", "error");
    } catch {
      showToast(isAr ? "فشل بدء الدفع" : "Failed to start checkout", "error");
    }
    setCheckoutLoading(null);
  }

  async function handlePortal() {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else showToast(data.error || "Failed", "error");
    } catch {
      showToast(isAr ? "فشل فتح إدارة الاشتراك" : "Failed to open billing portal", "error");
    }
    setPortalLoading(false);
  }

  function openContactModal() {
    setContactForm({
      name: user?.name || "",
      email: user?.email || "",
      orgName: "",
      mosqueCount: "",
      message: "",
    });
    setContactSent(false);
    setShowContactModal(true);
  }

  async function handleContactSubmit() {
    if (!contactForm.name || !contactForm.email || !contactForm.orgName || !contactForm.message) {
      showToast(isAr ? "يرجى ملء جميع الحقول المطلوبة" : "Please fill in all required fields", "error");
      return;
    }
    setContactSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });
      if (res.ok) {
        setContactSent(true);
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to send", "error");
      }
    } catch {
      showToast(isAr ? "فشل الإرسال" : "Failed to send", "error");
    }
    setContactSending(false);
  }

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load");
        return r.json();
      })
      .then((data) => {
        const u = data.user as UserData;
        const s = data.settings as SettingsData;
        setUser(u);
        setSettings(s);
        setName(u.name);
        setEmail(u.email);
        setAvatarUrl(u.avatar_url);
        setEmailAssigned(!!s.email_assigned);
        setThemeMode(s.theme_mode);
        setEditorFontSize(String(s.editor_font_size));
        setEffectiveAccountType(data.effectiveAccountType || u.account_type);
        setOrgContext(data.orgContext || null);
        if (data.orgMemberships && Array.isArray(data.orgMemberships)) {
          setMyOrgs(data.orgMemberships.map((m: { org_id: string; org_name: string; role: string }) => ({
            ...m,
            active: m.org_id === u.organization_id,
          })));
        }
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  }

  async function saveSection(section: string, body: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, ...body }),
      });
      if (!res.ok) throw new Error("Save failed");
      if (section === "appearance") {
        localStorage.setItem("jp_theme", body.theme_mode as string);
        localStorage.setItem("jp_editor_font", String(body.editor_font_size));
        applyTheme(body.theme_mode as string);
      }
      if (section === "profile") {
        updateSidebarAvatar(avatarUrl, body.name as string);
      }
      showToast(t("settings.settingsSaved"));
    } catch {
      showToast(t("settings.saveFailed"), "error");
    }
    setSaving(false);
  }

  function applyTheme(mode: string) {
    const root = document.documentElement;
    if (mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }

  function updateSidebarAvatar(url: string | null, userName: string) {
    const sidebarAvatar = document.querySelector("[data-sidebar-avatar]");
    if (sidebarAvatar) {
      if (url) {
        sidebarAvatar.textContent = "";
        const img = document.createElement("img");
        img.src = url;
        img.alt = userName;
        img.className = "w-8 h-8 object-cover rounded-full";
        sidebarAvatar.appendChild(img);
      } else {
        sidebarAvatar.textContent = userName?.[0] ?? "?";
      }
    }
    const sidebarName = document.querySelector("[data-sidebar-name]");
    if (sidebarName) sidebarName.textContent = userName;
  }

  async function handleDeleteAccount(scope: "all" | "personal" | "org") {
    const messages: Record<string, { en: string; ar: string }> = {
      all: {
        en: "Are you sure? ALL your data (personal + organization) will be permanently deleted.\n\nType DELETE to confirm:",
        ar: "هل أنت متأكد؟ سيتم حذف جميع بياناتك (الشخصية والمؤسسة) نهائياً.\n\nاكتب DELETE للتأكيد:",
      },
      personal: {
        en: "Are you sure? Your personal data (sermons, themes, individual subscription) will be deleted. Your organization membership will remain.\n\nType DELETE to confirm:",
        ar: "هل أنت متأكد؟ سيتم حذف بياناتك الشخصية (الخطب، المواضيع، الاشتراك الفردي). ستبقى عضويتك في المؤسسة.\n\nاكتب DELETE للتأكيد:",
      },
      org: {
        en: `Are you sure? The organization "${orgContext?.orgName}" and all its data will be permanently deleted. Your personal account will remain.\n\nType DELETE to confirm:`,
        ar: `هل أنت متأكد؟ سيتم حذف المؤسسة "${orgContext?.orgName}" وجميع بياناتها نهائياً. سيبقى حسابك الشخصي.\n\nاكتب DELETE للتأكيد:`,
      },
    };
    const typed = prompt(isAr ? messages[scope].ar : messages[scope].en);
    if (typed !== "DELETE") {
      if (typed !== null) showToast(isAr ? "اكتب DELETE للتأكيد" : "Type DELETE to confirm", "error");
      return;
    }
    setDeleting(true);
    try {
      const body: Record<string, string> = { scope };
      if (scope === "org" && orgContext) body.orgId = orgContext.orgId;
      const res = await fetch("/api/auth/delete-account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || (isAr ? "فشل الحذف" : "Delete failed"), "error"); setDeleting(false); return; }
      if (scope === "all") {
        router.push("/");
      } else {
        window.location.href = data.redirect || "/settings?tab=account";
      }
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error");
      setDeleting(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast(isAr ? "يجب أن تكون الصورة أقل من 5 ميغابايت" : "Image must be under 5MB", "error");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast(isAr ? "يرجى رفع ملف صورة" : "Please upload an image file", "error");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await fetch("/api/settings/avatar", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      if (data.avatar_url) {
        const newUrl = data.avatar_url + "?t=" + Date.now();
        setAvatarUrl(newUrl);
        updateSidebarAvatar(newUrl, name);
        showToast(isAr ? "تم تحديث الصورة" : "Photo updated");
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Failed to upload photo", "error");
    }
    setUploading(false);
  }

  function validateProfile(): boolean {
    let valid = true;
    setNameError("");
    setEmailError("");
    if (!name.trim()) {
      setNameError(t("settings.nameRequired"));
      valid = false;
    }
    if (!email.trim()) {
      setEmailError(t("settings.emailRequired"));
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError(t("settings.emailInvalid"));
      valid = false;
    }
    return valid;
  }

  function handleProfileSave() {
    if (!validateProfile()) return;
    saveSection("profile", { name: name.trim(), email: email.trim() });
  }

  const isOrg = !!orgContext;
  const isOrgAdmin = isOrg && (orgContext?.role === "admin" || orgContext?.role === "mosque_admin");
  const showSubscriptionTab = !isOrg || orgContext?.role === "admin";
  const navSections = allNavSections.filter((s) => s.id !== "subscription" || showSubscriptionTab);

  if (loading) return <SettingsSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-mute gap-3">
        <span className="material-symbols-outlined text-3xl text-red-400">error</span>
        <p className="text-sm">{t("settings.failedToLoad")}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors"
        >
          {t("settings.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {toast && (
        <div className={`fixed top-4 ${isAr ? "left-4" : "right-4"} z-50 text-white text-sm font-medium px-4 py-2.5 shadow-lg flex items-center gap-2 ${
          toast.type === "error" ? "bg-red-500" : "bg-primary"
        }`}>
          <span className="material-symbols-outlined text-base">
            {toast.type === "error" ? "error" : "check_circle"}
          </span>
          {toast.message}
        </div>
      )}
      {/* Section nav */}
      <div className={`hidden md:block w-56 ${isAr ? "border-l" : "border-r"} border-line p-4 shrink-0`}>
        <button
          onClick={() => window.location.href = "/dashboard"}
          className="flex items-center gap-2 px-3 py-2 mb-3 text-sm text-mute hover:text-primary transition-colors w-full text-start"
        >
          <span className="material-symbols-outlined text-base">{isAr ? "arrow_forward" : "arrow_back"}</span>
          {t("settings.backToApp")}
        </button>
        <div className="h-px bg-line mb-3" />
        <p className="text-[9px] font-bold text-mute tracking-[2px] uppercase mb-4 px-3">{t("settings.title")}</p>
        <nav className="flex flex-col gap-0.5">
          {navSections
            .filter((s) => s.id !== "organization" || isOrg)
            .map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors text-start ${
                  activeSection === s.id
                    ? "bg-primary/10 text-primary"
                    : "text-mute hover:bg-surface hover:text-ink"
                }`}
              >
                <span className="material-symbols-outlined text-lg">{s.icon}</span>
                {s.label}
              </button>
            ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-2xl">
        {/* Mobile back + section selector */}
        <div className="md:hidden mb-4">
          <button
            onClick={() => window.location.href = "/dashboard"}
            className="flex items-center gap-1.5 text-sm text-mute hover:text-primary transition-colors mb-3"
          >
            <span className="material-symbols-outlined text-base">{isAr ? "arrow_forward" : "arrow_back"}</span>
            {t("settings.backToApp")}
          </button>
        </div>
        <div className="md:hidden mb-6">
          <select
            value={activeSection}
            onChange={(e) => setActiveSection(e.target.value)}
            className="w-full border border-line px-3 py-2 text-sm bg-white"
          >
            {navSections
              .filter((s) => s.id !== "organization" || isOrg)
              .map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
          </select>
        </div>

        {/* Profile */}
        {activeSection === "profile" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.profile")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.personalInfo")}</p>

            <div className="flex items-center gap-5 mb-8">
              <div className="relative group">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={name} className="w-20 h-20 object-cover" />
                ) : (
                  <div className="w-20 h-20 bg-primary/20 flex items-center justify-center text-primary text-3xl font-bold">
                    {name?.[0] ?? "?"}
                  </div>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer disabled:cursor-wait"
                >
                  <span className="material-symbols-outlined text-white text-xl">
                    {uploading ? "hourglass_top" : "photo_camera"}
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{name || "—"}</p>
                <p className="text-xs text-mute capitalize">{effectiveAccountType}</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="text-xs text-primary font-semibold mt-1 hover:underline disabled:opacity-50"
                >
                  {uploading ? t("settings.uploading") : avatarUrl ? t("settings.changePhoto") : t("settings.uploadPhoto")}
                </button>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-1.5">{t("settings.fullName")}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setNameError(""); }}
                  className={`w-full border px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-primary ${
                    nameError ? "border-red-400" : "border-line"
                  }`}
                />
                {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
              </div>
              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-1.5">{t("settings.email")}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setEmailError(""); }}
                  className={`w-full border px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-primary ${
                    emailError ? "border-red-400" : "border-line"
                  }`}
                />
                {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
              </div>
              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-1.5">{t("settings.accountType")}</label>
                <div className="border border-line p-4 bg-surface">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary text-xl">
                      {effectiveAccountType === "institution" ? "domain" : effectiveAccountType === "organization" ? "mosque" : "person"}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink capitalize">{effectiveAccountType}</p>
                      <p className="text-xs text-mute">
                        {isOrg
                          ? (isAr ? `أنت تعمل حالياً ضمن ${orgContext?.orgName}` : `You are currently working within ${orgContext?.orgName}`)
                          : (isAr ? "حسابك الشخصي للتخطيط الفردي" : "Your personal account for individual planning")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={handleProfileSave}
                disabled={saving}
                className="px-6 py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>}
                {saving ? t("settings.saving") : t("settings.saveChanges")}
              </button>
            </div>
          </div>
        )}

        {/* Sermon Defaults */}
        {activeSection === "sermon" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.sermonDefaults")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.sermonDefaultsDesc")}</p>

            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-1.5">{t("settings.statusFlow")}</label>
                <div className="flex items-center gap-2 text-sm text-mute">
                  <span className="px-2.5 py-1 bg-surface border border-line text-xs font-bold">{t("status.draft").toUpperCase()}</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                  <span className="px-2.5 py-1 bg-accent-gold/10 text-accent-gold text-xs font-bold">{t("themes.planned").toUpperCase()}</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                  <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs font-bold">{t("status.ready").toUpperCase()}</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                  <span className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-bold">{t("status.delivered").toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Notifications */}
        {activeSection === "notifications" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.notifications")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.howReminded")}</p>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block">{t("settings.emailNotifications")}</label>

                <div className="flex items-center justify-between py-3 border-b border-line">
                  <div>
                    <p className="text-sm text-ink font-medium">{t("settings.sermonAssigned")}</p>
                    <p className="text-xs text-mute">{t("settings.sermonAssignedDesc")}</p>
                  </div>
                  <button
                    onClick={() => setEmailAssigned(!emailAssigned)}
                    className={`w-10 h-6 flex items-center px-0.5 transition-colors ${emailAssigned ? "bg-primary" : "bg-line"}`}
                  >
                    <div className={`w-5 h-5 bg-white shadow transition-transform ${emailAssigned ? "translate-x-4" : "translate-x-0"}`} />
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => saveSection("notifications", { friday_reminder: "3", email_assigned: emailAssigned, weekly_digest: false })}
              disabled={saving}
              className="mt-6 px-6 py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>}
              {saving ? t("settings.saving") : t("settings.saveChanges")}
            </button>
          </div>
        )}

        {/* Appearance */}
        {activeSection === "appearance" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.appearance")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.customizeAppearance")}</p>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-3">{t("settings.theme")}</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "light", label: t("settings.light"), icon: "light_mode" },
                    { value: "dark", label: t("settings.dark"), icon: "dark_mode" },
                    { value: "system", label: t("settings.system"), icon: "settings_brightness" },
                  ].map((th) => (
                    <button
                      key={th.value}
                      onClick={() => { setThemeMode(th.value); applyTheme(th.value); localStorage.setItem("jp_theme", th.value); saveSection("appearance", { theme_mode: th.value, editor_font_size: Number(editorFontSize) }); }}
                      className={`flex flex-col items-center gap-2 p-4 border transition-colors ${
                        themeMode === th.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-line bg-white text-mute hover:text-ink"
                      }`}
                    >
                      <span className="material-symbols-outlined text-2xl">{th.icon}</span>
                      <span className="text-sm font-medium">{th.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase block mb-1.5">{t("settings.editorFontSize")}</label>
                <div className="flex items-center gap-3">
                  {["14", "16", "18", "20"].map((size) => (
                    <button
                      key={size}
                      onClick={() => { setEditorFontSize(size); localStorage.setItem("jp_editor_font", size); saveSection("appearance", { theme_mode: themeMode, editor_font_size: Number(size) }); }}
                      className={`w-12 h-10 border text-sm font-medium transition-colors ${
                        editorFontSize === size
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-line bg-white text-mute hover:text-ink"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                  <span className="text-xs text-mute">px</span>
                </div>
                <div className="mt-3 border border-line p-4 bg-surface">
                  <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase mb-2">{t("settings.preview")}</p>
                  <p style={{ fontSize: `${editorFontSize}px` }} className="font-[var(--font-arabic)] text-ink text-right" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
                  <p style={{ fontSize: `${Number(editorFontSize) - 2}px` }} className="text-mute italic mt-1">In the name of Allah, the Most Gracious, the Most Merciful.</p>
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs text-mute flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
              {t("settings.autoSaved")}
            </p>
          </div>
        )}

        {/* Subscription */}
        {activeSection === "subscription" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.subscription")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.managePlan")}</p>

            {subLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : subscription?.isOrgManaged && user?.role !== "admin" && subscription.status !== "none" ? (
              <div className="bg-surface border border-line p-6 text-center">
                <span className="material-symbols-outlined text-primary text-4xl mb-3 block">admin_panel_settings</span>
                <p className="text-sm font-semibold text-ink mb-2">
                  {isAr ? `خطتك تدار بواسطة ${subscription.orgName || "مؤسستك"}` : `Managed by ${subscription.orgName || "your organization"}`}
                </p>
                <p className="text-xs text-mute">
                  {isAr ? "تواصل مع مسؤول مؤسستك لإدارة الاشتراك." : "Contact your organization admin to manage the subscription."}
                </p>
                {subscription.status && subscription.status !== "none" && (
                  <div className="flex items-center justify-center gap-2 text-xs text-mute mt-4">
                    <span className={`material-symbols-outlined text-sm ${
                      subscription.status === "active" || subscription.status === "trialing" ? "text-primary" : "text-red-500"
                    }`}>
                      {subscription.status === "active" || subscription.status === "trialing" ? "check_circle" : "error"}
                    </span>
                    <span className="capitalize">{subscription.status}</span>
                  </div>
                )}
              </div>
            ) : subscription && (subscription.status === "active" || subscription.status === "trialing") ? (
              <>
                <div className={`border-2 ${subscription.plan === "institution" ? "border-accent-gold/30" : "border-primary/20"} p-6 mb-6`}>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase">{t("settings.currentPlan")}</p>
                      <p className={`text-xl font-bold mt-1 capitalize ${subscription.plan === "institution" ? "text-accent-gold" : "text-primary"}`}>{subscription.plan}</p>
                    </div>
                    <div className="text-end">
                      <p className="text-2xl font-bold text-ink">
                        {subscription.plan === "institution" && subscription.institutionDetails?.customPriceCents
                          ? <>${(subscription.institutionDetails.customPriceCents / 100).toLocaleString()}<span className="text-sm font-normal text-mute">/mo</span></>
                          : subscription.plan === "institution"
                            ? (isAr ? "مخصص" : "Custom")
                            : <>{subscription.plan === "organization" ? "$50" : "$10"}<span className="text-sm font-normal text-mute">/mo</span></>}
                      </p>
                    </div>
                  </div>

                  {subscription.plan === "institution" && subscription.institutionDetails && (
                    <div className="grid grid-cols-2 gap-3 mb-4 py-3 border-t border-b border-line">
                      <div>
                        <p className="text-[10px] font-bold text-mute tracking-[1px] uppercase">{isAr ? "المساجد" : "Mosques"}</p>
                        <p className="text-sm font-semibold text-ink mt-0.5">
                          {isAr ? `حتى ${subscription.institutionDetails.maxMosques ?? 20}` : `Up to ${subscription.institutionDetails.maxMosques ?? 20}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-mute tracking-[1px] uppercase">{isAr ? "الخطباء" : "Khatibs"}</p>
                        <p className="text-sm font-semibold text-ink mt-0.5">
                          {isAr ? `حتى ${subscription.institutionDetails.maxKhatibs ?? 10}` : `Up to ${subscription.institutionDetails.maxKhatibs ?? 10}`}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-mute">
                    <span className={`material-symbols-outlined text-sm ${subscription.plan === "institution" ? "text-accent-gold" : "text-primary"}`}>check_circle</span>
                    {subscription.status === "trialing" ? (
                      isAr ? `فترة تجريبية — تنتهي ${new Date(subscription.trialEnd!).toLocaleDateString(isAr ? "ar-SA" : "en-US")}` :
                      `Trial — ends ${new Date(subscription.trialEnd!).toLocaleDateString()}`
                    ) : subscription.cancelAtPeriodEnd ? (
                      isAr ? `ملغى — ينتهي ${new Date(subscription.currentPeriodEnd).toLocaleDateString(isAr ? "ar-SA" : "en-US")}` :
                      `Cancels ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                    ) : (
                      isAr ? `نشط — يُجدد ${new Date(subscription.currentPeriodEnd).toLocaleDateString(isAr ? "ar-SA" : "en-US")}` :
                      `Active — renews ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase mb-3">{t("settings.billing")}</p>
                  <div className="space-y-3">
                    {subscription.plan === "institution" && !subscription.institutionDetails?.hasStripeAccount ? (
                      <div className="py-3 px-4 border border-line bg-surface">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-accent-gold text-lg">info</span>
                          <div>
                            <p className="text-sm text-ink font-medium">{isAr ? "الفوترة تُدار بواسطة خطبة" : "Billing managed by Khutba"}</p>
                            <p className="text-xs text-mute mt-0.5">{isAr ? "سيتم إرسال الفاتورة إلى بريدك الإلكتروني." : "An invoice will be sent to your email when ready."}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={handlePortal}
                        disabled={portalLoading}
                        className="w-full flex items-center justify-between py-3 px-4 border border-line hover:bg-surface transition-colors disabled:opacity-50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-mute text-lg">credit_card</span>
                          <p className="text-sm text-ink font-medium">{isAr ? "إدارة الاشتراك والفواتير" : "Manage subscription & invoices"}</p>
                        </div>
                        <span className="material-symbols-outlined text-mute text-base">{isAr ? "arrow_back" : "arrow_forward"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="bg-surface border border-line p-6 mb-6 text-center">
                  <span className="material-symbols-outlined text-primary text-4xl mb-3 block">credit_card_off</span>
                  <p className="text-sm font-semibold text-ink mb-1">{isAr ? "لا يوجد اشتراك نشط" : "No active subscription"}</p>
                  <p className="text-xs text-mute mb-4">
                    {subscription && subscription.status !== "none"
                      ? (isAr ? "اشتراكك منتهي. اختر خطة لإعادة التفعيل." : "Your subscription has ended. Choose a plan to reactivate.")
                      : (isAr ? "ابدأ بفترة تجريبية مجانية لمدة 14 يوماً" : "Start with a free 14-day trial")}
                  </p>
                </div>

                <div className="flex justify-center mb-6">
                  <div className="inline-flex gap-px bg-line/40 rounded-full overflow-hidden border border-line/40">
                    <button
                      onClick={() => setBillingInterval("monthly")}
                      className={`px-5 py-2 text-sm font-bold transition-all ${billingInterval === "monthly" ? "bg-primary text-white" : "bg-surface text-ink/60 hover:bg-surface/80"}`}
                    >
                      {isAr ? "شهري" : "Monthly"}
                    </button>
                    <button
                      onClick={() => setBillingInterval("yearly")}
                      className={`flex flex-col items-center gap-0.5 px-5 py-2 text-sm font-bold transition-all ${billingInterval === "yearly" ? "bg-primary text-white" : "bg-surface text-ink/60 hover:bg-surface/80"}`}
                    >
                      <span>{isAr ? "سنوي" : "Yearly"}</span>
                      <span className={`text-[10px] ${billingInterval === "yearly" ? "text-accent-gold" : "text-primary/60"}`}>{isAr ? "وفّر 10%" : "Save 10%"}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-line p-5">
                    <p className="text-xs font-bold text-mute tracking-[1.5px] uppercase mb-1">{isAr ? "فردي" : "Individual"}</p>
                    <p className="text-2xl font-bold text-ink mb-1">${billingInterval === "yearly" ? "9" : "10"}<span className="text-sm font-normal text-mute">/mo</span></p>
                    {billingInterval === "yearly" && <p className="text-xs text-primary mb-1">{isAr ? "$108 تُدفع سنوياً" : "$108 billed yearly"}</p>}
                    <p className="text-xs text-mute mb-4">{isAr ? "للخطيب الفرد" : "For solo khatibs"}</p>
                    <ul className="space-y-1.5 mb-5">
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-primary text-sm">check</span> {isAr ? "تخطيط سنوي كامل" : "Full annual planning"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-primary text-sm">check</span> {isAr ? "محرر عربي + إنجليزي" : "Arabic + English editor"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-primary text-sm">check</span> {isAr ? "تقويم الجمعة" : "Friday calendar"}</li>
                    </ul>
                    <button
                      onClick={() => handleCheckout("individual")}
                      disabled={!!checkoutLoading}
                      className="w-full py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {checkoutLoading === "individual" && <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>}
                      {subscription && subscription.status !== "none"
                        ? (isAr ? "اشترك الآن" : "Subscribe now")
                        : (isAr ? "ابدأ التجربة المجانية" : "Start free trial")}
                    </button>
                  </div>

                  <div className="border-2 border-primary p-5 relative">
                    <div className="absolute -top-3 left-4 bg-primary text-white text-[10px] font-bold px-2.5 py-0.5 tracking-wider uppercase">
                      {isAr ? "للمساجد" : "For mosques"}
                    </div>
                    <p className="text-xs font-bold text-mute tracking-[1.5px] uppercase mb-1">{isAr ? "مؤسسة" : "Organization"}</p>
                    <p className="text-2xl font-bold text-ink mb-1">${billingInterval === "yearly" ? "45" : "50"}<span className="text-sm font-normal text-mute">/mo</span></p>
                    {billingInterval === "yearly" && <p className="text-xs text-primary mb-1">{isAr ? "$540 تُدفع سنوياً" : "$540 billed yearly"}</p>}
                    <p className="text-xs text-mute mb-4">{isAr ? "لعدة خطباء" : "For multiple khatibs"}</p>
                    <ul className="space-y-1.5 mb-5">
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-primary text-sm">check</span> {isAr ? "كل ميزات الفردي" : "Everything in Individual"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-accent-gold text-sm">check</span> {isAr ? "حتى 10 خطباء" : "Up to 10 khatibs"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-accent-gold text-sm">check</span> {isAr ? "جدول وتعيينات" : "Schedule & assignments"}</li>
                    </ul>
                    <button
                      onClick={() => handleCheckout("organization")}
                      disabled={!!checkoutLoading}
                      className="w-full py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {checkoutLoading === "organization" && <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>}
                      {subscription && subscription.status !== "none"
                        ? (isAr ? "اشترك الآن" : "Subscribe now")
                        : (isAr ? "ابدأ التجربة المجانية" : "Start free trial")}
                    </button>
                  </div>

                  <div className="border border-accent-gold p-5 relative">
                    <div className="absolute -top-3 left-4 bg-accent-gold text-white text-[10px] font-bold px-2.5 py-0.5 tracking-wider uppercase">
                      {isAr ? "للمؤسسات" : "Multi-mosque"}
                    </div>
                    <p className="text-xs font-bold text-mute tracking-[1.5px] uppercase mb-1">{isAr ? "مؤسسة" : "Institution"}</p>
                    <p className="text-2xl font-bold text-ink mb-1">{isAr ? "مخصص" : "Custom"}</p>
                    <p className="text-xs text-mute mb-4">{isAr ? "لعدة مساجد" : "For multiple mosques"}</p>
                    <ul className="space-y-1.5 mb-5">
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-primary text-sm">check</span> {isAr ? "كل ميزات المؤسسة" : "Everything in Organization"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-accent-gold text-sm">check</span> {isAr ? "مساجد متعددة" : "Multiple mosques"}</li>
                      <li className="flex items-center gap-2 text-xs text-ink"><span className="material-symbols-outlined text-accent-gold text-sm">check</span> {isAr ? "إدارة مركزية" : "Centralized management"}</li>
                    </ul>
                    <button
                      onClick={openContactModal}
                      className="w-full py-2.5 bg-accent-gold text-white text-sm font-semibold hover:opacity-90 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">mail</span>
                      {isAr ? "تواصل معنا" : "Contact us"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Organization */}
        {activeSection === "organization" && isOrg && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.organization")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.manageMasjid")}</p>

            {myOrgs.length > 1 && (
              <div className="mb-6">
                <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase mb-3">{t("settings.myOrgs")}</p>
                <div className="space-y-2">
                  {myOrgs.map((org) => (
                    <div key={org.org_id} className={`flex items-center gap-3 px-4 py-3 border rounded ${org.active ? "border-primary bg-primary/5" : "border-line bg-white"}`}>
                      <span className="material-symbols-outlined text-primary text-lg">mosque</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{org.org_name}</p>
                        <p className="text-[11px] text-mute">{org.role}</p>
                      </div>
                      {org.active ? (
                        <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">{t("settings.activeOrg")}</span>
                      ) : (
                        <button
                          onClick={async () => {
                            setSwitchingOrg(org.org_id);
                            await fetch("/api/settings", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ section: "org_switch", org_id: org.org_id }),
                            });
                            setSwitchingOrg(null);
                            window.location.reload();
                          }}
                          disabled={switchingOrg === org.org_id}
                          className="px-3 py-1.5 text-[11px] font-semibold text-primary bg-white border border-primary/30 rounded hover:bg-primary/5 transition-colors disabled:opacity-50"
                        >
                          {switchingOrg === org.org_id ? "..." : t("settings.switchOrg")}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-surface border border-line p-6 text-center">
              <span className="material-symbols-outlined text-primary text-4xl mb-3 block">group</span>
              <p className="text-sm text-ink font-medium mb-2">
                {isAr ? "إدارة الخطباء والجدول الزمني" : "Manage khatibs and schedule"}
              </p>
              <p className="text-xs text-mute mb-4">
                {isAr ? "أضف خطباء، أرسل دعوات، وأدر جدول الجمعة من لوحة المؤسسة." : "Add khatibs, send invites, and manage the Friday schedule from the organization dashboard."}
              </p>
              <div className="flex items-center justify-center gap-3">
                <a href="/org/khatibs" className="px-5 py-2 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors">
                  {isAr ? "إدارة الخطباء" : "Manage Khatibs"}
                </a>
                <a href="/org/schedule" className="px-5 py-2 border border-line bg-white text-ink text-sm font-medium hover:bg-surface transition-colors">
                  {isAr ? "جدول الجمعة" : "Friday Schedule"}
                </a>
              </div>
            </div>

            {user?.role === "khatib" && (
              <div className="mt-6 border-t border-line pt-6">
                <p className="text-[10px] font-bold text-red-600 tracking-[1.5px] uppercase mb-2">{isAr ? "مغادرة المؤسسة" : "Leave Organization"}</p>
                <p className="text-xs text-mute mb-3">{isAr ? "سيتم حذف تعييناتك المستقبلية وستصبح حساباً فردياً." : "Your future assignments will be cleared and your account will become individual."}</p>
                <button
                  onClick={async () => {
                    const confirmed = confirm(isAr ? "هل أنت متأكد من مغادرة المؤسسة؟" : "Are you sure you want to leave this organization?");
                    if (!confirmed) return;
                    try {
                      const res = await fetch("/api/org/leave", { method: "POST" });
                      if (!res.ok) { const d = await res.json(); showToast(d.error || "Failed", "error"); return; }
                      showToast(isAr ? "تمت المغادرة" : "You have left the organization");
                      setTimeout(() => window.location.reload(), 800);
                    } catch {
                      showToast(isAr ? "فشلت المغادرة" : "Failed to leave organization", "error");
                    }
                  }}
                  className="px-5 py-2 border border-red-300 bg-white text-red-600 text-sm font-medium hover:bg-red-50 transition-colors"
                >
                  {isAr ? "مغادرة المؤسسة" : "Leave Organization"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Account */}
        {activeSection === "account" && (
          <div>
            <h2 className="text-xl font-bold text-ink mb-1">{t("settings.account")}</h2>
            <p className="text-sm text-mute mb-6">{t("settings.securityData")}</p>

            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase mb-3">{t("settings.changePassword")}</p>
                <div className="space-y-3">
                  <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder={t("settings.currentPassword")} className="w-full border border-line px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-primary" />
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("settings.newPassword")} className="w-full border border-line px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-primary" />
                  <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder={t("settings.confirmPassword")} className="w-full border border-line px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-primary" />
                </div>
                <button
                  disabled={changingPassword}
                  onClick={async () => {
                    if (!currentPassword || !newPassword) { showToast(isAr ? "يرجى ملء جميع الحقول" : "Please fill all fields", "error"); return; }
                    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[^A-Za-z0-9]/.test(newPassword)) {
                      showToast(isAr ? "كلمة المرور يجب أن تحتوي على حرف كبير وصغير ورقم ورمز خاص" : "Password needs uppercase, lowercase, number, and special character", "error"); return;
                    }
                    if (newPassword !== confirmNewPassword) { showToast(isAr ? "كلمتا المرور غير متطابقتين" : "Passwords don't match", "error"); return; }
                    setChangingPassword(true);
                    try {
                      const res = await fetch("/api/auth/change-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword }) });
                      const data = await res.json();
                      if (!res.ok) { showToast(data.error || "Failed", "error"); return; }
                      showToast(isAr ? "تم تحديث كلمة المرور" : "Password updated");
                      setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword("");
                    } catch { showToast(isAr ? "فشل تحديث كلمة المرور" : "Failed to update password", "error"); }
                    finally { setChangingPassword(false); }
                  }}
                  className="mt-3 px-6 py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors disabled:opacity-50"
                >{changingPassword ? (isAr ? "جاري التحديث..." : "Updating...") : t("settings.updatePassword")}</button>
              </div>

              <div className="border-t border-line pt-6">
                <p className="text-[10px] font-bold text-mute tracking-[1.5px] uppercase mb-2">{t("settings.exportData")}</p>
                <p className="text-xs text-mute mb-3">{t("settings.exportDesc")}</p>
                <button
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/export");
                      if (!res.ok) throw new Error("Export failed");
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `khutba-export-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showToast(isAr ? "تم تصدير البيانات" : "Data exported");
                    } catch {
                      showToast(isAr ? "فشل تصدير البيانات" : "Failed to export data", "error");
                    }
                  }}
                  className="px-5 py-2 border border-line bg-white text-ink text-sm font-medium hover:bg-surface transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-base">download</span>
                  {t("settings.exportAll")}
                </button>
              </div>

              <div className="border-t border-line pt-6">
                <p className="text-[10px] font-bold text-red-600 tracking-[1.5px] uppercase mb-2">{t("settings.dangerZone")}</p>

                {myOrgs.length > 0 && isOrgAdmin && orgContext ? (
                  <div className="space-y-4">
                    <div className="p-4 border border-red-200 bg-red-50/50">
                      <p className="text-sm font-medium text-red-700 mb-1">
                        {isAr ? `حذف المؤسسة: ${orgContext.orgName}` : `Delete organization: ${orgContext.orgName}`}
                      </p>
                      <p className="text-xs text-mute mb-3">
                        {isAr ? "سيتم حذف المؤسسة وجميع بياناتها. سيبقى حسابك الشخصي." : "Deletes this organization and all its data. Your personal account will remain."}
                      </p>
                      <button onClick={() => handleDeleteAccount("org")} disabled={deleting} className="px-5 py-2 border border-red-300 bg-white text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                        {deleting ? t("settings.deleting") : (isAr ? "حذف المؤسسة" : "Delete Organization")}
                      </button>
                    </div>

                    <div className="p-4 border border-red-200 bg-red-50/50">
                      <p className="text-sm font-medium text-red-700 mb-1">
                        {isAr ? "حذف الحساب الشخصي" : "Delete personal account"}
                      </p>
                      <p className="text-xs text-mute mb-3">
                        {isAr ? "سيتم حذف بياناتك الشخصية (الخطب، المواضيع، الاشتراك الفردي). ستبقى عضويتك في المؤسسة." : "Deletes your personal data (sermons, themes, individual subscription). Your organization membership will remain."}
                      </p>
                      <button onClick={() => handleDeleteAccount("personal")} disabled={deleting} className="px-5 py-2 border border-red-300 bg-white text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                        {deleting ? t("settings.deleting") : (isAr ? "حذف الحساب الشخصي" : "Delete Personal Account")}
                      </button>
                    </div>

                    <div className="p-4 border border-red-300 bg-red-50">
                      <p className="text-sm font-medium text-red-700 mb-1">
                        {isAr ? "حذف كل شيء" : "Delete everything"}
                      </p>
                      <p className="text-xs text-mute mb-3">
                        {isAr ? "سيتم حذف حسابك بالكامل وجميع بياناتك الشخصية والمؤسسة نهائياً. لا يمكن التراجع." : "Permanently deletes your entire account, all personal data, and organization data. Cannot be undone."}
                      </p>
                      <button onClick={() => handleDeleteAccount("all")} disabled={deleting} className="px-5 py-2 border border-red-400 bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50">
                        {deleting ? t("settings.deleting") : (isAr ? "حذف كل شيء نهائياً" : "Delete Everything")}
                      </button>
                    </div>
                  </div>
                ) : myOrgs.length > 0 ? (
                  <div className="space-y-4">
                    <div className="p-4 border border-red-200 bg-red-50/50">
                      <p className="text-sm font-medium text-red-700 mb-1">
                        {isAr ? "حذف الحساب الشخصي" : "Delete personal account"}
                      </p>
                      <p className="text-xs text-mute mb-3">
                        {isAr ? "سيتم حذف بياناتك الشخصية. ستبقى عضويتك في المؤسسة." : "Deletes your personal data. Your organization membership will remain."}
                      </p>
                      <button onClick={() => handleDeleteAccount("personal")} disabled={deleting} className="px-5 py-2 border border-red-300 bg-white text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                        {deleting ? t("settings.deleting") : (isAr ? "حذف الحساب الشخصي" : "Delete Personal Account")}
                      </button>
                    </div>

                    <div className="p-4 border border-red-300 bg-red-50">
                      <p className="text-sm font-medium text-red-700 mb-1">
                        {isAr ? "حذف كل شيء" : "Delete everything"}
                      </p>
                      <p className="text-xs text-mute mb-3">
                        {isAr ? "سيتم حذف حسابك بالكامل نهائياً. لا يمكن التراجع." : "Permanently deletes your entire account and all data. Cannot be undone."}
                      </p>
                      <button onClick={() => handleDeleteAccount("all")} disabled={deleting} className="px-5 py-2 border border-red-400 bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50">
                        {deleting ? t("settings.deleting") : (isAr ? "حذف كل شيء نهائياً" : "Delete Everything")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-mute mb-3">{t("settings.deleteAccountDesc")}</p>
                    <button onClick={() => handleDeleteAccount("all")} disabled={deleting} className="px-5 py-2 border border-red-300 bg-white text-red-600 text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50">{deleting ? t("settings.deleting") : t("settings.deleteAccount")}</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Institution Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowContactModal(false)}>
          <div className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h3 className="text-lg font-bold text-ink">{isAr ? "استفسار خطة المؤسسة" : "Institution Plan Inquiry"}</h3>
              <button onClick={() => setShowContactModal(false)} className="p-1 text-mute hover:text-ink">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {contactSent ? (
              <div className="p-8 text-center">
                <span className="material-symbols-outlined text-primary text-5xl mb-4 block">check_circle</span>
                <h3 className="text-lg font-bold text-ink mb-2">{isAr ? "تم الإرسال!" : "Message Sent!"}</h3>
                <p className="text-sm text-mute mb-6">{isAr ? "سنتواصل معك قريباً." : "We'll get back to you shortly."}</p>
                <button onClick={() => setShowContactModal(false)} className="px-6 py-2.5 bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors">
                  {isAr ? "إغلاق" : "Close"}
                </button>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-mute block mb-1">{isAr ? "الاسم" : "Name"} *</label>
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-line text-sm text-ink focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-mute block mb-1">{isAr ? "البريد الإلكتروني" : "Email"} *</label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-line text-sm text-ink focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-mute block mb-1">{isAr ? "اسم المؤسسة" : "Organization Name"} *</label>
                  <input
                    type="text"
                    value={contactForm.orgName}
                    onChange={(e) => setContactForm({ ...contactForm, orgName: e.target.value })}
                    placeholder={isAr ? "مثال: مركز إسلامي" : "e.g. Islamic Center of Calgary"}
                    className="w-full px-3 py-2 border border-line text-sm text-ink placeholder:text-ink/25 focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-mute block mb-1">{isAr ? "عدد المساجد" : "Number of Mosques"}</label>
                  <input
                    type="text"
                    value={contactForm.mosqueCount}
                    onChange={(e) => setContactForm({ ...contactForm, mosqueCount: e.target.value })}
                    placeholder={isAr ? "مثال: 3-5" : "e.g. 3-5"}
                    className="w-full px-3 py-2 border border-line text-sm text-ink placeholder:text-ink/25 focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-mute block mb-1">{isAr ? "الرسالة" : "Message"} *</label>
                  <textarea
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    rows={4}
                    placeholder={isAr ? "أخبرنا عن احتياجاتك..." : "Tell us about your needs..."}
                    className="w-full px-3 py-2 border border-line text-sm text-ink placeholder:text-ink/25 focus:outline-none focus:border-primary resize-none"
                  />
                </div>
                <button
                  onClick={handleContactSubmit}
                  disabled={contactSending}
                  className="w-full py-2.5 bg-accent-gold text-white text-sm font-semibold hover:opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {contactSending && <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>}
                  {isAr ? "إرسال" : "Send Message"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
