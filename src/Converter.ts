import "./polyfills.ts";
import * as comlink from "comlink";
import type { ConvertPathNode, FileData, HandlerDefinition } from "./FormatHandler";
import { createRemoteContext, type IProgressStore } from "./ui/ProgressStore";
import { getHandler } from "./handlers/index.js";
import type { ConvertSettings } from "./Quality.ts";

if (!("window" in globalThis)) {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
}

type ConvertResult = { inputFiles: FileData[] } & (
  | {
      ok: false;
      error: {
        name: string;
        stack?: string;
        message: string;
      };
    }
  | { ok: true; outputFiles: FileData[] }
);

const clamp = (p: number) => (Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0);

export class Converter {
  public name: string;
  private defs?: HandlerDefinition[];

  public constructor(name: string, baseUrl: string) {
    this.name = name;
    globalThis.baseUrl = baseUrl;
  }

  public init(defs: HandlerDefinition[]) {
    console.log(`Initializing converter ${this.name}...`);
    this.defs = defs;
    console.log(`Converter ${this.name} ready.`);
  }

  public async doConvert(
    handlerDef: HandlerDefinition,
    path: [ConvertPathNode, ConvertPathNode],
    inputFiles: FileData[],
    { currentStep, totalSteps }: { currentStep: number; totalSteps: number },
    progressStore: IProgressStore,
    abortPort: MessagePort,
    settings: ConvertSettings = {},
  ): Promise<ConvertResult> {
    const controller = new AbortController();
    abortPort.addEventListener("message", ({ data }) => {
      if (data === "abort") controller.abort();
    });
    abortPort.start();

    // Handlers report 0..1 for their own step; map that onto the whole path so
    // the bar keeps moving forward across multi-step conversions.
    const pathProgress: IProgressStore = {
      progress: (message, p) =>
        progressStore.progress(message, (currentStep - 1 + clamp(p)) / totalSteps),
      log: (...args) => progressStore.log(...args),
    };
    const ctx = createRemoteContext(pathProgress, handlerDef.name, controller.signal, settings);

    try {
      if (!this.defs) throw new Error("Converter not ready.");
      const def = this.defs.find((handler) => handler.name === handlerDef.name);
      if (!def) throw new Error(`Handler "${handlerDef.name}" not found.`);

      if (!def.supportedFormats)
        throw new Error(`Handler "${def.name}" doesn't support any formats.`);

      const inputFormat =
        def.supportedFormats.find(
          (c) => c.from && c.mime === path[0].format.mime && c.format === path[0].format.format,
        ) || (def.supportAnyInput ? path[0].format : undefined);

      if (!inputFormat)
        throw new Error(
          `Handler "${def.name}" doesn't support the "${path[0].format.format}" format.`,
        );

      const handler = await getHandler(def.name);

      if (!handler.ready) {
        ctx.log(`Initializing ${def.name}...`);
        await handler.init();
        if (!handler.ready) throw new Error(`Handler "${def.name}" not ready after init.`);
      }

      ctx.log(
        `Converting ${path[0].format.format} → ${path[1].format.format} using ${this.name} converter`,
      );
      ctx.progress(`${def.name}: ${path[0].format.format} → ${path[1].format.format}`, 0);

      const outputFiles = (
        await Promise.all([
          handler.doConvert(inputFiles, inputFormat, path[1].format, ctx),
          new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        ])
      )[0];

      ctx.log(`Step ${currentStep}/${totalSteps} complete`);
      if (outputFiles.some((c) => !c.bytes.length)) throw "Output is empty.";
      if (inputFiles.length !== 0 && outputFiles.length === 0)
        throw new Error("No files produced.");

      return comlink.transfer({ ok: true, inputFiles, outputFiles }, [
        ...new Set([...inputFiles, ...outputFiles].map((file) => file.bytes.buffer)),
      ]);
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      return comlink.transfer(
        {
          ok: false,
          inputFiles,
          error: {
            name: error.name,
            message: error.message,
            stack: error.stack,
          },
        },
        [...new Set([...inputFiles].map((file) => file.bytes.buffer))],
      );
    } finally {
      abortPort.close();
    }
  }
}

if (typeof document === "undefined") comlink.expose(Converter);
