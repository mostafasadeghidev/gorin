import { Check, Download, Globe, Monitor } from "lucide-preact";
import { PopupData } from "src/ui";
import { popupOpen } from "src/ui/PopupStore";
import StyledButton from "src/ui/components/StyledButton";
import { t } from "src/ui/i18n";
import { InstallPrompt, installApp } from "src/ui/pwa";
import { desktopUpdater } from "src/ui/UpdateStore";

import "./index.css";

const RELEASES = "https://github.com/mostafasadeghidev/gorin/releases/latest";
const download = (file: string) => `${RELEASES}/download/${file}`;

type Platform = "windows" | "mac" | "linux" | "android" | "ios" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1))
    return "ios";
  if (/windows/i.test(ua)) return "windows";
  if (/macintosh|mac os/i.test(ua)) return "mac";
  if (/linux|cros/i.test(ua)) return "linux";
  return "other";
}

const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

const DESKTOP_DOWNLOADS: { platform: Platform; name: string; links: [string, string][] }[] = [
  {
    platform: "windows",
    name: "Windows",
    links: [
      ["install.winInstaller", "gorin-win-x64.exe"],
      ["install.winPortable", "gorin-win-x64-portable.exe"],
    ],
  },
  { platform: "mac", name: "macOS (Apple Silicon)", links: [["DMG", "gorin-mac-arm64.dmg"]] },
  { platform: "linux", name: "Linux", links: [["AppImage", "gorin-linux-x86_64.AppImage"]] },
];

function WebAppOption({ platform }: { platform: Platform }) {
  let action: preact.JSX.Element;
  if (isStandalone()) {
    action = (
      <p className="install-status">
        <Check size={16} aria-hidden="true" /> {t("install.webInstalled")}
      </p>
    );
  } else if (InstallPrompt.value) {
    action = (
      <StyledButton className="install-action" onClick={() => void installApp()}>
        <Download size={16} aria-hidden="true" />
        <span>{t("install.webButton")}</span>
      </StyledButton>
    );
  } else {
    // Safari and Firefox don't let a page offer installing; point to the browser's own menu
    const hint =
      platform === "ios"
        ? "install.webHintIos"
        : platform === "android"
          ? "install.webHintAndroid"
          : "install.webHintOther";
    action = <p className="install-hint">{t(hint)}</p>;
  }

  return (
    <section className="install-option">
      <h2>
        <Globe size={18} aria-hidden="true" /> {t("install.webTitle")}
      </h2>
      <p>{t("install.webDesc")}</p>
      {action}
    </section>
  );
}

function DesktopOption({ platform }: { platform: Platform }) {
  // The visitor's own system first
  const downloads = DESKTOP_DOWNLOADS.toSorted(
    (a, b) => Number(b.platform === platform) - Number(a.platform === platform),
  );
  return (
    <section className="install-option">
      <h2>
        <Monitor size={18} aria-hidden="true" /> {t("install.desktopTitle")}
      </h2>
      <p>{t("install.desktopDesc")}</p>
      <ul className="install-downloads">
        {downloads.map((d) => (
          <li key={d.platform} className={d.platform === platform ? "is-current" : undefined}>
            <span className="install-os">
              <bdi dir="ltr">{d.name}</bdi>
            </span>
            <span className="install-links">
              {d.links.map(([label, file]) => (
                <a key={file} href={download(file)} rel="noopener">
                  <Download size={14} aria-hidden="true" />
                  {label.startsWith("install.") ? t(label as "install.winInstaller") : label}
                </a>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="install-note">{t("install.unsigned")}</p>
    </section>
  );
}

function openInstallChoices() {
  const platform = detectPlatform();
  const mobile = platform === "android" || platform === "ios";
  PopupData.value = {
    dismissible: true,
    buttonText: t("install.close"),
    className: "install-popup",
    contents: (
      <div className="install-content">
        <h1>{t("install.title")}</h1>
        <p>{t("install.intro")}</p>
        {/* Phones can only use the web app; on computers the full app comes first */}
        {mobile ? (
          <WebAppOption platform={platform} />
        ) : (
          <>
            <DesktopOption platform={platform} />
            <WebAppOption platform={platform} />
          </>
        )}
      </div>
    ),
  };
  popupOpen.value = true;
}

/** Lets visitors choose between installing the website and downloading the desktop app */
export default function InstallButton() {
  // Already inside the desktop app
  if (desktopUpdater) return null;

  return (
    <StyledButton className="install-button" title={t("pwa.install")} onClick={openInstallChoices}>
      <Download size={16} aria-hidden="true" />
      <span>{t("pwa.install")}</span>
    </StyledButton>
  );
}
