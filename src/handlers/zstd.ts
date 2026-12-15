import { compress, init } from "@bokuweb/zstd-wasm";
import type { FileData, FileFormat, FormatHandler } from "../FormatHandler.ts";
import Formats from "src/Formats.ts";

const LEVEL = 3;

/** Compresses tar archives into .tar.zst. */
class zstdHandler implements FormatHandler {
  public readonly name = "zstd";
  public supportedFormats = [
    Formats.TAR.builder("tar").from(),
    Formats.TAR_ZST.builder("zst").lossless().to(),
  ];
  public ready = false;

  async init() {
    await init();
    this.ready = true;
  }

  async doConvert(inputFiles: FileData[], _inputFormat: FileFormat): Promise<FileData[]> {
    return inputFiles.map((file) => ({
      name: `${file.name}.zst`,
      bytes: new Uint8Array(compress(file.bytes, LEVEL)),
    }));
  }
}

export default zstdHandler;
