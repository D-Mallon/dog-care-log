import { useEffect, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.tsx";
import { ChevronRightIcon, PencilIcon } from "../components/Icons.tsx";
import {
  changePassword,
  loadAccountUser,
  loadPreferences,
  requestEmailChange,
  savePreferences,
  signOutOtherSessions,
  updateDisplayName,
  validateEmail,
  validatePasswordChange,
  type AccountUser,
  type ProfilePreferences,
} from "../lib/profile.ts";
import { uploadAvatar } from "../lib/avatar.ts";

type ProfileSettingsScreenProps = {
  onBack?: () => void;
  showBack?: boolean;
  onOpenHousehold?: () => void;
  onOpenPricing?: () => void;
  onOpenAccount?: () => void;
  onOpenLegal?: () => void;
  onUpdated: () => void;
};

const inputClass =
  "w-full rounded-xl border border-warm-brown/20 bg-cream px-3 py-2.5 text-sm text-text-dark focus:outline-none focus:border-warm-brown";
const labelClass =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-text-muted";

type Notice = { type: "success" | "error"; text: string } | null;

export default function ProfileSettingsScreen({
  onBack,
  showBack = false,
  onOpenHousehold,
  onOpenPricing,
  onOpenAccount,
  onOpenLegal,
  onUpdated,
}: ProfileSettingsScreenProps) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [preferences, setPreferences] = useState<ProfilePreferences | null>(
    null,
  );
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [confirmSignOutOthers, setConfirmSignOutOthers] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const account = await loadAccountUser();
        const prefs = await loadPreferences(account.userId);
        if (!active) return;
        setUser(account);
        setDisplayName(account.displayName);
        setAvatarUrl(account.avatarUrl);
        setPreferences(prefs);
      } catch (error) {
        console.error("Error loading profile:", error);
        if (active) {
          setNotice({
            type: "error",
            text: "Couldn't load your profile. Please reload and try again.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || savingName) return;
    setSavingName(true);
    setNotice(null);
    try {
      await updateDisplayName(displayName);
      setUser({ ...user, displayName: displayName.trim() });
      setDisplayName(displayName.trim());
      setNotice({ type: "success", text: "Display name updated." });
      onUpdated();
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't update your display name.",
      });
    } finally {
      setSavingName(false);
    }
  }

  async function handleAvatarChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user || savingAvatar) return;

    setSavingAvatar(true);
    setNotice(null);
    try {
      const url = await uploadAvatar(file, user.userId);
      setAvatarUrl(url);
      setNotice({ type: "success", text: "Profile photo updated." });
      onUpdated();
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't upload that photo.",
      });
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleEmailChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingEmail) return;
    const validation = validateEmail(newEmail);
    if (validation) {
      setNotice({ type: "error", text: validation });
      return;
    }
    setSavingEmail(true);
    setNotice(null);
    try {
      await requestEmailChange(newEmail);
      setEmailOpen(false);
      setNewEmail("");
      setNotice({
        type: "success",
        text: "Confirmation sent. Check the new inbox and follow the link before signing in with it.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't start the email change. Please try again.",
      });
    } finally {
      setSavingEmail(false);
    }
  }

  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;
    const validation = validatePasswordChange(
      currentPassword,
      newPassword,
      confirmPassword,
    );
    if (validation) {
      setNotice({ type: "error", text: validation });
      return;
    }
    setSavingPassword(true);
    setNotice(null);
    try {
      await changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice({
        type: "success",
        text: "Password updated. Other devices have been signed out.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't update your password. Please try again.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSavePreferences() {
    if (!user || !preferences || savingPreferences) return;
    setSavingPreferences(true);
    setNotice(null);
    try {
      await savePreferences(user.userId, preferences);
      setNotice({
        type: "success",
        text: "Notification preferences saved.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't save your preferences.",
      });
    } finally {
      setSavingPreferences(false);
    }
  }

  async function handleSignOutOthers() {
    if (signingOutOthers) return;
    setSigningOutOthers(true);
    setNotice(null);
    try {
      await signOutOtherSessions();
      setNotice({
        type: "success",
        text: "Other sessions have been signed out.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't sign out other sessions.",
      });
    } finally {
      setSigningOutOthers(false);
      setConfirmSignOutOthers(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[560px] pt-2">
        {showBack && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-6 flex items-center gap-1.5 text-sm font-medium text-warm-brown hover:opacity-70"
          >
            ← Back
          </button>
        )}
        <p role="status" className="text-sm text-text-muted">
          Loading your profile…
        </p>
      </div>
    );
  }

  if (!user || !preferences) {
    return (
      <div className="mx-auto max-w-[560px] pt-2">
        {showBack && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-6 flex items-center gap-1.5 text-sm font-medium text-warm-brown hover:opacity-70"
          >
            ← Back
          </button>
        )}
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          {notice?.text ?? "Couldn't load your profile."}
        </p>
      </div>
    );
  }

  const initial = user.displayName.trim().charAt(0).toUpperCase() || "?";
  const quickLinks = [
    onOpenHousehold
      ? {
          label: "Household & invite",
          detail: "Invite partners or sitters and manage members.",
          onClick: onOpenHousehold,
        }
      : null,
    onOpenPricing
      ? {
          label: "Plan & billing",
          detail: "View your plan, trial or manage invoices.",
          onClick: onOpenPricing,
        }
      : null,
    onOpenAccount
      ? {
          label: "Account & data",
          detail: "Export household data or delete your account.",
          onClick: onOpenAccount,
        }
      : null,
    onOpenLegal
      ? {
          label: "Privacy & terms",
          detail: "Read our privacy policy and terms of service.",
          onClick: onOpenLegal,
        }
      : null,
  ].filter(Boolean) as { label: string; detail: string; onClick: () => void }[];

  return (
    <div className="mx-auto max-w-[560px] pt-2">
      {showBack && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-6 flex items-center gap-1.5 text-sm font-medium text-warm-brown hover:opacity-70"
        >
          ← Back
        </button>
      )}

      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-text-muted">
          your account
        </p>
        <h1 className="font-fraunces text-3xl font-bold text-warm-brown">
          Your profile
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Manage your pack, household identity, notifications and sign-in
          security.
        </p>
      </div>

      {quickLinks.length > 0 && (
        <section className="mb-6 overflow-hidden rounded-3xl border border-warm-brown/10 bg-white shadow-sm">
          <div className="divide-y divide-warm-brown/10">
            {quickLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-cream/70"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-warm-brown">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-text-muted">
                    {item.detail}
                  </span>
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-text-muted" />
              </button>
            ))}
          </div>
        </section>
      )}

      {notice && (
        <p
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-5 rounded-xl p-3 text-sm ${
            notice.type === "error"
              ? "bg-rose-50 text-rose-700"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.text}
        </p>
      )}

      <section className="mb-6 rounded-3xl border border-warm-brown/10 bg-white p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="relative">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-light-tan font-fraunces text-xl font-bold text-warm-brown">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                initial
              )}
            </div>
            <label className="absolute -bottom-2 -right-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-warm-brown text-white shadow-sm transition hover:opacity-90">
              <PencilIcon className="h-4 w-4" />
              <span className="sr-only">Change profile photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => void handleAvatarChange(event)}
                disabled={savingAvatar}
                className="hidden"
              />
            </label>
          </div>
          <div>
            <h2 className="font-fraunces text-lg font-bold text-warm-brown">
              Household identity
            </h2>
            <p className="text-xs text-text-muted">
              {savingAvatar
                ? "Uploading photo…"
                : "Shown as “Logged by …” to other members."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName}>
          <label htmlFor="profile-display-name" className={labelClass}>
            Display name
          </label>
          <div className="flex gap-2">
            <input
              id="profile-display-name"
              value={displayName}
              maxLength={80}
              onChange={(event) => setDisplayName(event.target.value)}
              className={inputClass}
              autoComplete="nickname"
            />
            <button
              type="submit"
              disabled={savingName || displayName.trim() === user.displayName}
              className="shrink-0 rounded-xl bg-warm-brown px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {savingName ? "Saving…" : "Save"}
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-warm-brown/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className={labelClass}>Email</p>
              <p className="text-sm font-medium text-text-dark">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmailOpen((open) => !open);
                setNewEmail("");
              }}
              className="text-sm font-semibold text-warm-brown underline underline-offset-2 hover:opacity-70"
            >
              {emailOpen ? "Cancel" : "Change email"}
            </button>
          </div>

          {emailOpen && (
            <form onSubmit={handleEmailChange} className="mt-3">
              <label htmlFor="profile-new-email" className={labelClass}>
                New email
              </label>
              <div className="flex gap-2">
                <input
                  id="profile-new-email"
                  type="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  className={inputClass}
                  autoComplete="email"
                  required
                />
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="shrink-0 rounded-xl bg-warm-brown px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
                >
                  {savingEmail ? "Sending…" : "Send link"}
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-text-muted">
                A confirmation link is sent to the new address. The change is
                not active until you open it.
              </p>
            </form>
          )}
        </div>
      </section>

      <section className="mb-6 rounded-3xl border border-warm-brown/10 bg-white p-5">
        <h2 className="mb-1 font-fraunces text-lg font-bold text-warm-brown">
          Notifications
        </h2>
        <p className="mb-4 text-xs leading-relaxed text-text-muted">
          These are saved now and will drive email reminders and summaries when
          email delivery is enabled.
        </p>

        <div className="space-y-3">
          {[
            {
              key: "emailReminders" as const,
              label: "Care reminders",
              detail: "Feeding, walks, toilet breaks and medication.",
            },
            {
              key: "weeklySummary" as const,
              label: "Weekly progress summary",
              detail: "A seven-day recap of care and potty progress.",
            },
            {
              key: "productUpdates" as const,
              label: "Product updates",
              detail: "Occasional news about new Loggi features.",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start gap-3 rounded-xl bg-cream p-3"
            >
              <input
                type="checkbox"
                checked={preferences[item.key]}
                onChange={(event) =>
                  setPreferences({
                    ...preferences,
                    [item.key]: event.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-warm-brown focus:ring-warm-brown"
              />
              <span>
                <span className="block text-sm font-medium text-text-dark">
                  {item.label}
                </span>
                <span className="block text-xs text-text-muted">
                  {item.detail}
                </span>
              </span>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleSavePreferences()}
          disabled={savingPreferences}
          className="mt-4 w-full rounded-xl bg-warm-brown py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          {savingPreferences ? "Saving…" : "Save preferences"}
        </button>
      </section>

      <section className="mb-6 rounded-3xl border border-warm-brown/10 bg-white p-5">
        <h2 className="mb-1 font-fraunces text-lg font-bold text-warm-brown">
          Password
        </h2>
        <p className="mb-4 text-xs text-text-muted">
          Enter your current password to set a new one. Other devices will be
          signed out.
        </p>

        <form onSubmit={handlePasswordChange} className="space-y-3">
          <div>
            <label htmlFor="profile-current-password" className={labelClass}>
              Current password
            </label>
            <input
              id="profile-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={inputClass}
              autoComplete="current-password"
            />
          </div>
          <div>
            <label htmlFor="profile-new-password" className={labelClass}>
              New password
            </label>
            <input
              id="profile-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={inputClass}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="profile-confirm-password" className={labelClass}>
              Confirm new password
            </label>
            <input
              id="profile-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={inputClass}
              autoComplete="new-password"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="w-full rounded-xl border border-warm-brown/20 py-2.5 text-sm font-semibold text-warm-brown hover:bg-light-tan disabled:opacity-40"
          >
            {savingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>

      <section className="mb-6 rounded-3xl border border-warm-brown/10 bg-white p-5">
        <h2 className="mb-1 font-fraunces text-lg font-bold text-warm-brown">
          Security
        </h2>
        <p className="mb-4 text-xs text-text-muted">
          Sign out of Loggi on any other phone, tablet or computer.
        </p>
        <button
          type="button"
          onClick={() => setConfirmSignOutOthers(true)}
          disabled={signingOutOthers}
          className="w-full rounded-xl border border-warm-brown/20 py-2.5 text-sm font-semibold text-warm-brown hover:bg-light-tan disabled:opacity-40"
        >
          {signingOutOthers ? "Signing out…" : "Sign out other sessions"}
        </button>
      </section>

      {confirmSignOutOthers && (
        <ConfirmDialog
          title="Sign out every other device?"
          description="This device will stay signed in."
          confirmLabel="Sign out other sessions"
          pending={signingOutOthers}
          onConfirm={() => void handleSignOutOthers()}
          onCancel={() => setConfirmSignOutOthers(false)}
        >
          <p className="text-sm text-text-muted">
            Any other phone, tablet or computer signed in to your account will
            need your password to sign in again.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
