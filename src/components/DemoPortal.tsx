import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Monitor,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { BrandMark, ctaPrimaryInk, ctaSecondary } from "./ui/primitives";

type DemoMode = "login" | "register";
type Step = "credentials" | "verify" | "dashboard";
type Tab = "overview" | "sessions" | "security" | "apps";

interface DemoSession {
  id: string;
  device: string;
  ip: string;
  last: string;
  current?: boolean;
}

const SAMPLE_SESSIONS: DemoSession[] = [
  { id: "ses_7f2a", device: "Chrome on macOS", ip: "103.218.111.98", last: "Just now", current: true },
  { id: "ses_3d91", device: "Safari on iPhone", ip: "49.207.184.12", last: "12 minutes ago" },
  { id: "ses_b604", device: "Edge on Windows", ip: "103.218.111.41", last: "Yesterday, 19:42" },
];

const RECOVERY_CODES = ["7K4M-2Q9P", "VT8X-6DL1", "R3CW-05HJ", "9M2B-Y7TE"];

const CLIENTS = [
  {
    id: "va_client_7d9281608c59b46f",
    name: "People dashboard",
    scopes: "openid · profile · email",
    secret: "va_sec_demo_only_4f8c2a1b",
  },
  {
    id: "va_client_3c10fe88a4b7d2e1",
    name: "Analytics service",
    scopes: "openid · email",
    secret: "va_sec_demo_only_9b6d5e30",
  },
];

const STEPS: Array<{ key: Step; label: string }> = [
  { key: "credentials", label: "Credentials" },
  { key: "verify", label: "Verification" },
  { key: "dashboard", label: "Workspace" },
];

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "sessions", label: "Sessions" },
  { key: "security", label: "Security" },
  { key: "apps", label: "Applications" },
];

export function DemoPortal({ mode, onExit }: { mode: DemoMode; onExit: () => void }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState(mode === "login" ? "apoorva@example.com" : "");
  const [password, setPassword] = useState(mode === "login" ? "demo-password" : "");
  const [confirm, setConfirm] = useState("");
  const [digits, setDigits] = useState<string[]>(() => Array<string>(6).fill(""));
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [sessions, setSessions] = useState<DemoSession[]>(SAMPLE_SESSIONS);
  const [otpEnabled, setOtpEnabled] = useState(true);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [revealedClient, setRevealedClient] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, [step]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onExit();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onExit]);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied to the clipboard.`);
    } catch {
      setNotice(`${label}: ${value}`);
    }
  };

  const submitCredentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setNotice("Enter an email address and a password to continue.");
      return;
    }
    if (mode === "register") {
      if (password.length < 12) {
        setNotice("Use at least 12 characters for the demo password.");
        return;
      }
      if (password !== confirm) {
        setNotice("The two passwords do not match.");
        return;
      }
    }
    setNotice(null);
    setStep("verify");
  };

  const updateDigit = (index: number, raw: string) => {
    const value = raw.replace(/\D/g, "").slice(-1);
    setDigits((previous) => previous.map((digit, i) => (i === index ? value : digit)));
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    event.preventDefault();
    const next = Array<string>(6).fill("");
    for (let i = 0; i < text.length; i += 1) next[(index + i) % 6] = text[i] ?? "";
    setDigits(next);
    otpRefs.current[Math.min(index + text.length, 5)]?.focus();
  };

  const handleDigitKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const verify = () => {
    if (digits.join("") !== "123456") {
      setNotice("That code is not the demo code. Enter 123456 to continue.");
      return;
    }
    setNotice(null);
    setStep("dashboard");
  };

  const revoke = (id: string, device: string) => {
    setSessions((previous) => previous.filter((session) => session.id !== id));
    setNotice(`${device} was revoked. This is sample data only.`);
  };

  const resetToCredentials = () => {
    setStep("credentials");
    setNotice(null);
    setDigits(Array<string>(6).fill(""));
  };

  const renderStepRail = () => (
    <aside className="border-b border-[#1E2838] px-5 py-6 lg:border-b-0 lg:border-r lg:px-7 lg:py-9">
      <p className="font-mono text-[11px] tracking-[0.12em] text-[#94A3B8]">Demo flow</p>
      <ol className="mt-5 space-y-0">
        {STEPS.map((item, index) => {
          const active = step === item.key;
          const done = STEPS.findIndex((candidate) => candidate.key === step) > index;
          return (
            <li key={item.key} className="relative flex gap-3 pb-6 last:pb-0">
              {index < STEPS.length - 1 ? (
                <span className={`absolute left-[13px] top-7 h-full w-px ${done ? "bg-[#F07A26]" : "bg-[#1E2838]"}`} aria-hidden="true" />
              ) : null}
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center border font-mono text-[11px] ${
                  done
                    ? "border-[#F07A26] bg-[#F07A26] text-[#1b1206]"
                    : active
                      ? "border-[#F07A26] bg-[#0E1420] text-[#F07A26]"
                      : "border-[#1E2838] bg-[#0E1420] text-[#94A3B8]"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : String(index + 1).padStart(2, "0")}
              </span>
              <span className={`pt-1 text-[13px] ${active ? "font-semibold text-white" : done ? "text-[#c7d2e0]" : "text-[#94A3B8]"}`}>
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-8 border border-[#1E2838] bg-[#0E1420] p-4">
        <p className="font-mono text-[11px] text-[#F07A26]">Sandbox</p>
        <p className="mt-2 text-[12px] leading-5 text-[#94A3B8]">
          Everything here is sample data. Nothing is sent to the identity API and no account is created.
        </p>
      </div>
    </aside>
  );

  const renderCredentials = () => (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-6 sm:px-8">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#F07A26]">
            <KeyRound className="h-3.5 w-3.5" />
            {mode === "register" ? "New account" : "Returning principal"}
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-white">
            {mode === "register" ? "Create your demo account" : "Welcome back"}
          </h2>
          <p className="mt-2 max-w-[52ch] text-[14px] leading-6 text-[#94A3B8]">
            {mode === "register"
              ? "Walk through sign-up and verification with sample credentials."
              : "Sign in with the sample account to explore the workspace."}
          </p>
        </div>
        <form onSubmit={submitCredentials} className="space-y-5 px-6 py-7 sm:px-8">
          <label className="block">
            <span className="text-[13px] font-medium text-white">Work email</span>
            <input
              ref={firstFieldRef}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
            />
          </label>
          <label className="block">
            <span className="text-[13px] font-medium text-white">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 12 characters"
              className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
            />
          </label>
          {mode === "register" ? (
            <label className="block">
              <span className="text-[13px] font-medium text-white">Confirm password</span>
              <input
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder="Repeat your password"
                className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
              />
            </label>
          ) : null}
          {notice ? (
            <p role="status" aria-live="polite" className="border border-[#F97066]/40 bg-[#F97066]/10 px-3.5 py-3 text-[13px] text-[#FFB4A9]">
              {notice}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="submit" className={ctaPrimaryInk}>
              {mode === "register" ? "Create demo account" : "Continue to verification"}
            </button>
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => {
                  setEmail("apoorva@example.com");
                  setPassword("demo-password");
                  setNotice(null);
                  firstFieldRef.current?.focus();
                }}
                className={ctaSecondary}
              >
                Fill sample credentials
              </button>
            ) : null}
          </div>
        </form>
      </div>
      <p className="mt-4 text-[12px] leading-5 text-[#94A3B8]">
        This demo runs entirely in your browser. Use any email and a 12-character password for sign-up.
      </p>
    </div>
  );

  const renderVerify = () => (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="flex items-center justify-between gap-4 border-b border-[#1E2838] px-6 py-5 sm:px-8">
          <div>
            <p className="font-mono text-[11px] text-[#F07A26]">Second factor</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-white">Enter your code</h2>
          </div>
          <button type="button" onClick={() => setStep("credentials")} className="inline-flex items-center gap-2 text-[13px] text-[#94A3B8] hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
        <div className="px-6 py-7 sm:px-8">
          <p className="text-[14px] leading-6 text-[#94A3B8]">
            A six-digit code was sent to <span className="font-mono text-white">{email || "your demo inbox"}</span>.
          </p>
          <div className="mt-4 border border-[#F07A26]/30 bg-[#F07A26]/[0.07] px-4 py-3">
            <p className="font-mono text-[11px] text-[#F07A26]">Demo code</p>
            <p className="mt-1 font-mono text-lg tracking-[0.4em] text-white">123456</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Six digit verification code">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  otpRefs.current[index] = element;
                }}
                aria-label={`Digit ${index + 1}`}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={digit}
                onChange={(event) => updateDigit(index, event.target.value)}
                onPaste={(event) => handlePaste(event, index)}
                onKeyDown={(event) => handleDigitKeyDown(event, index)}
                className="h-14 w-11 border border-[#1E2838] bg-[#080C14] text-center font-mono text-xl text-white outline-none focus:border-[#F07A26] sm:w-12"
              />
            ))}
          </div>
          {notice ? (
            <p role="status" aria-live="polite" className="mt-5 border border-[#F97066]/40 bg-[#F97066]/10 px-3.5 py-3 text-[13px] text-[#FFB4A9]">
              {notice}
            </p>
          ) : null}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" onClick={verify} className={ctaPrimaryInk}>
              Verify and continue
            </button>
            <button
              type="button"
              onClick={() => {
                setDigits(Array<string>(6).fill(""));
                setNotice("Demo code resent: 123456");
                otpRefs.current[0]?.focus();
              }}
              className={ctaSecondary}
            >
              Resend code
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active sessions", value: String(sessions.length) },
          { label: "Factors enrolled", value: String(Number(otpEnabled) + Number(totpEnabled)) },
          { label: "OAuth clients", value: String(CLIENTS.length) },
          { label: "Account status", value: "Active" },
        ].map((metric) => (
          <div key={metric.label} className="border border-[#1E2838] bg-[#0E1420] p-4">
            <p className="font-mono text-[11px] text-[#94A3B8]">{metric.label}</p>
            <p className="mt-3 font-display text-2xl font-bold text-white">{metric.value}</p>
          </div>
        ))}
      </div>
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-5">
          <h3 className="font-display text-lg font-semibold text-white">Identity record</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Sample principal used by this demo.</p>
        </div>
        <dl className="grid gap-x-8 gap-y-5 px-6 py-6 sm:grid-cols-2">
          {[
            ["Email", email || "apoorva@example.com"],
            ["Role", "Administrator (demo)"],
            ["Status", "Active"],
            ["User ID", "00000000-0000-0000-0000-000000000001"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="font-mono text-[11px] text-[#94A3B8]">{label}</dt>
              <dd className="mt-1 break-all font-mono text-[13px] text-white">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center gap-2 border-t border-[#1E2838] px-6 py-4 text-[13px] text-[#10B981]">
          <ShieldCheck className="h-4 w-4" /> All access controls satisfied in this demo
        </div>
      </div>
    </div>
  );

  const renderSessions = () => (
    <div className="border border-[#1E2838] bg-[#0E1420]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2838] px-6 py-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Active sessions</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Revoke a sample session to see the state update.</p>
        </div>
        <span className="font-mono text-[11px] text-[#94A3B8]">{sessions.length} live</span>
      </div>
      <div className="divide-y divide-[#1E2838]">
        {sessions.length === 0 ? (
          <p className="px-6 py-10 text-center text-[13px] text-[#94A3B8]">No sample sessions remain. Sign out and back in to reset the demo.</p>
        ) : (
          sessions.map((session) => (
            <div key={session.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#1E2838] bg-[#080C14] text-[#F07A26]">
                {session.device.includes("iPhone") ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
              </span>
              <div className="min-w-[160px] flex-1">
                <p className="text-[13px] font-medium text-white">{session.device}</p>
                <p className="font-mono text-[11px] text-[#94A3B8]">{session.ip} · {session.id}</p>
              </div>
              <span className="text-[12px] text-[#94A3B8]">{session.last}</span>
              {session.current ? (
                <span className="border border-[#10B981]/40 px-2 py-1 font-mono text-[10px] text-[#10B981]">This device</span>
              ) : (
                <button
                  type="button"
                  onClick={() => revoke(session.id, session.device)}
                  className="border border-[#F97066]/40 px-3 py-1.5 text-[12px] font-medium text-[#FFB4A9] hover:bg-[#F97066]/10"
                >
                  Revoke
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-4">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-5">
          <h3 className="font-display text-lg font-semibold text-white">Second factors</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Toggle a factor to see how the demo records the change.</p>
        </div>
        {[
          { label: "Email OTP", detail: "Six-digit code delivered out of band", on: otpEnabled, set: setOtpEnabled },
          { label: "Authenticator app", detail: "Time-based codes from an enrolled device", on: totpEnabled, set: setTotpEnabled },
        ].map((factor) => (
          <div key={factor.label} className="flex items-center justify-between gap-4 border-b border-[#1E2838] px-6 py-4 last:border-b-0">
            <div>
              <p className="text-[13px] font-medium text-white">{factor.label}</p>
              <p className="mt-1 text-[12px] text-[#94A3B8]">{factor.detail}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={factor.on}
              aria-label={factor.label}
              onClick={() => {
                factor.set(!factor.on);
                setNotice(`${factor.label} ${factor.on ? "disabled" : "enabled"} in the demo.`);
              }}
              className={`relative h-7 w-12 shrink-0 border ${factor.on ? "border-[#F07A26] bg-[#F07A26]/20" : "border-[#1E2838] bg-[#080C14]"}`}
            >
              <span className={`absolute top-[5px] h-4 w-4 ${factor.on ? "left-[27px] bg-[#F07A26]" : "left-[5px] bg-[#94A3B8]"}`} />
            </button>
          </div>
        ))}
      </div>
      <div className="border border-[#1E2838] bg-[#0E1420] px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Recovery codes</h3>
            <p className="mt-1 text-[12px] text-[#94A3B8]">Sample codes shown for illustration.</p>
          </div>
          <button type="button" onClick={() => copy(RECOVERY_CODES.join("\n"), "Recovery codes")} className={ctaSecondary}>
            <Copy className="mr-2 h-3.5 w-3.5" /> Copy codes
          </button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {RECOVERY_CODES.map((code) => (
            <code key={code} className="border border-[#1E2838] bg-[#080C14] px-3 py-2 font-mono text-[12px] text-white">{code}</code>
          ))}
        </div>
      </div>
    </div>
  );

  const renderApps = () => (
    <div className="border border-[#1E2838] bg-[#0E1420]">
      <div className="border-b border-[#1E2838] px-6 py-5">
        <h3 className="font-display text-lg font-semibold text-white">OAuth applications</h3>
        <p className="mt-1 text-[13px] text-[#94A3B8]">Sample relying parties registered in the demo workspace.</p>
      </div>
      <div className="divide-y divide-[#1E2838]">
        {CLIENTS.map((client) => (
          <div key={client.id} className="px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[14px] font-medium text-white">{client.name}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-[#94A3B8]">{client.id}</p>
              </div>
              <span className="border border-[#10B981]/40 px-2 py-1 font-mono text-[10px] text-[#10B981]">Active</span>
            </div>
            <p className="mt-3 font-mono text-[11px] text-[#94A3B8]">Scopes: {client.scopes}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRevealedClient(revealedClient === client.id ? null : client.id)}
                className={ctaSecondary}
              >
                {revealedClient === client.id ? "Hide secret" : "Reveal secret"}
              </button>
              {revealedClient === client.id ? (
                <>
                  <code className="border border-[#F07A26]/40 bg-[#F07A26]/[0.07] px-3 py-2 font-mono text-[11px] text-white">{client.secret}</code>
                  <button type="button" onClick={() => copy(client.secret, "Client secret")} className="text-[12px] text-[#F07A26] hover:text-white">
                    Copy
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="mx-auto w-full max-w-[1040px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] text-[#F07A26]">Sample workspace</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-white">Your identity, in one place</h2>
          <p className="mt-2 text-[14px] text-[#94A3B8]">Signed in as {email || "apoorva@example.com"}.</p>
        </div>
        <button
          type="button"
          onClick={resetToCredentials}
          className="inline-flex items-center gap-2 border border-[#1E2838] px-4 py-2.5 text-[13px] text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out of demo
        </button>
      </div>

      <div className="mt-7 flex gap-1 overflow-x-auto border-b border-[#1E2838]" role="tablist" aria-label="Demo workspace sections">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-[13px] font-medium transition-colors ${
              tab === item.key ? "border-[#F07A26] text-white" : "border-transparent text-[#94A3B8] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === "overview" ? renderOverview() : null}
        {tab === "sessions" ? renderSessions() : null}
        {tab === "security" ? renderSecurity() : null}
        {tab === "apps" ? renderApps() : null}
      </div>

      {notice ? (
        <p role="status" aria-live="polite" className="mt-6 border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-[13px] text-[#a7f3d0]">
          {notice}
        </p>
      ) : null}
    </div>
  );

  return (
    <motion.div
      className="fixed inset-0 z-[90] overflow-y-auto bg-[#060910]"
      style={{ backgroundColor: "#060910" }}
      role="dialog"
      aria-modal="true"
      aria-label="VaultAuth product demo"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? undefined : { opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div ref={dialogRef} className="mx-auto flex min-h-full w-full max-w-[1400px] flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#1E2838] bg-[#060910]/95 px-5 py-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-white">VaultAuth</span>
            <span className="border border-[#1E2838] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">SSO</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden border border-[#F07A26]/40 px-2.5 py-1 font-mono text-[10px] text-[#F07A26] sm:inline">
              Demo · sample data
            </span>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 border border-[#1E2838] px-3 py-2 text-[12px] font-medium text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
            >
              Exit demo <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <div className="grid flex-1 lg:grid-cols-[280px_minmax(0,1fr)]">
          {renderStepRail()}
          <div className="min-w-0 px-5 py-8 sm:px-10 lg:py-12">
            {step === "credentials" ? renderCredentials() : null}
            {step === "verify" ? renderVerify() : null}
            {step === "dashboard" ? renderDashboard() : null}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
