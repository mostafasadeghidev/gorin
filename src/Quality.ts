/**
 * The output quality preset. Kept free of UI imports so handlers in workers
 * can use it. Only the last step of a route applies it: earlier steps would
 * just lose quality the final format then has to carry.
 */

export type QualityPreset = "high" | "balanced" | "small";

export interface ConvertSettings {
  quality?: QualityPreset;
}

/** Encoder quality for lossy images, 1–100. */
export const IMAGE_QUALITY: Record<QualityPreset, number> = { high: 92, balanced: 80, small: 60 };

/** Bitrate for lossy audio, in kbit/s. */
export const AUDIO_KBPS: Record<QualityPreset, number> = { high: 192, balanced: 128, small: 64 };

const LEVEL: Record<QualityPreset, 0 | 1 | 2> = { high: 0, balanced: 1, small: 2 };

const LOSSY_AUDIO_MUXERS = new Set([
  "mp3",
  "mp2",
  "ogg",
  "opus",
  "adts",
  "ipod",
  "mp4",
  "mov",
  "matroska",
  "webm",
  "3gp",
  "flv",
  "asf",
]);

/**
 * FFmpeg arguments that set encoder quality for a muxer's default encoders.
 * Options an encoder doesn't know are only warned about by FFmpeg, and the
 * handler retries without these if a conversion still fails.
 */
export function ffmpegQualityArgs(
  muxer: string,
  isVideo: boolean,
  hasAudio: boolean,
  preset: QualityPreset,
): string[] {
  const level = LEVEL[preset];
  const args: string[] = [];
  if (isVideo) {
    if (["mp4", "mov", "matroska", "flv", "ipod"].includes(muxer)) {
      args.push("-crf", String([18, 23, 30][level])); // libx264
    } else if (muxer === "webm") {
      args.push("-crf", String([24, 33, 42][level]), "-b:v", "0"); // libvpx-vp9
    } else if (muxer === "ogg") {
      args.push("-q:v", String([8, 6, 4][level])); // libtheora
    } else if (["avi", "mpeg", "mpegts", "3gp"].includes(muxer)) {
      args.push("-q:v", String([3, 5, 10][level])); // mpeg4 / mpeg2video
    }
  }
  if (hasAudio && LOSSY_AUDIO_MUXERS.has(muxer)) args.push("-b:a", `${AUDIO_KBPS[preset]}k`);
  return args;
}

/** Image formats where encoder quality means lossy compression strength. */
export const LOSSY_IMAGE_FORMATS = new Set([
  "jpeg",
  "jpg",
  "jpe",
  "pjpeg",
  "webp",
  "avif",
  "heic",
  "heif",
  "jxl",
  "jp2",
  "j2k",
  "j2c",
]);
