import * as pako from "pako";
import type { FileData, FileFormat, FormatHandler } from "../FormatHandler.ts";
import Formats from "src/Formats.ts";
import { changeExt } from "src/common/index.ts";

const isGzip = (bytes: Uint8Array) => bytes[0] === 0x1f && bytes[1] === 0x8b;

/** SVGZ is a gzip-compressed SVG. */
class svgzHandler implements FormatHandler {
  public readonly name = "svgz";
  public supportedFormats = [
    Formats.SVG.builder("svg").lossless().fromTo(),
    Formats.SVGZ.builder("svgz").lossless().fromTo(),
  ];
  public ready = false;

  async init() {
    this.ready = true;
  }

  async doConvert(
    inputFiles: FileData[],
    _inputFormat: FileFormat,
    outputFormat: FileFormat,
  ): Promise<FileData[]> {
    return inputFiles.map((file) => {
      const svg = isGzip(file.bytes) ? pako.ungzip(file.bytes) : file.bytes;
      return {
        name: changeExt(file.name, outputFormat.extension),
        bytes: outputFormat.internal === "svgz" ? pako.gzip(svg) : svg,
      };
    });
  }
}

export default svgzHandler;
