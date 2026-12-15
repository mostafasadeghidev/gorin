import { PopupData } from "src/ui";
import { popupOpen } from "src/ui/PopupStore";
import { TriangleAlert } from "lucide-preact";
import tippy from "tippy.js";
import { useEffect, useRef } from "preact/hooks";
import StyledButton, { ButtonVariant } from "src/ui/components/StyledButton";
import { CurrentLang, t, type MessageKey } from "src/ui/i18n";
import { useWorkers } from "src/main";

import "./index.css";

const CODECS = ["VideoEncoder", "VideoDecoder", "AudioEncoder", "AudioDecoder"];

type Warning = { feature: string; effect: MessageKey };

function getWarnings(): Warning[] {
  const warnings: Warning[] = [];
  if (!("WebAssembly" in globalThis))
    warnings.push({ feature: "WebAssembly", effect: "browserWarn.wasm" });
  if (!("OffscreenCanvas" in globalThis))
    warnings.push({ feature: "OffscreenCanvas", effect: "browserWarn.canvas" });
  if (!globalThis.crossOriginIsolated)
    warnings.push({ feature: t("browserWarn.threadsName"), effect: "browserWarn.threads" });
  if (!useWorkers) warnings.push({ feature: "Web Workers", effect: "browserWarn.workers" });
  const missing = CODECS.filter((name) => !(name in globalThis));
  if (missing.length) {
    warnings.push({
      feature: missing.length === CODECS.length ? "WebCodecs" : `WebCodecs (${missing.join(", ")})`,
      effect: "browserWarn.codecs",
    });
  }
  return warnings;
}

/**
 * Shown only when the browser lacks something conversions rely on. Render it
 * once formats are ready: worker support and isolation aren't settled before.
 */
export default function BrowserWarningButton() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const warnings = getWarnings();

  useEffect(() => {
    if (!btnRef.current) return;
    const instance = tippy(btnRef.current, {
      content: t("browserWarn.label"),
      placement: "bottom",
      delay: [300, 0],
    });
    return () => instance.destroy();
  }, [CurrentLang.value, warnings.length]);

  if (!warnings.length) return null;

  const onClick = () => {
    PopupData.value = {
      dismissible: true,
      buttonText: t("help.gotIt"),
      contents: (
        <div className="browser-warning-content">
          <h1>{t("browserWarn.label")}</h1>
          <p>{t("browserWarn.intro")}</p>
          <ul>
            {warnings.map(({ feature, effect }) => (
              <li key={feature}>
                <strong>
                  <bdi dir="ltr">{feature}</bdi>
                </strong>
                : {t(effect)}
              </li>
            ))}
          </ul>
        </div>
      ),
    };
    popupOpen.value = true;
  };

  return (
    <StyledButton
      buttonRef={btnRef}
      className="browser-warning-button"
      variant={ButtonVariant.Icon}
      ariaLabel={t("browserWarn.label")}
      onClick={onClick}
    >
      <TriangleAlert size={18} aria-hidden="true" />
    </StyledButton>
  );
}
