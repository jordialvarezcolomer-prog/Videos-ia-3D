import { Config } from "@remotion/cli/config";
import Q from "./render-quality.json";

// Same numbers as scripts/render.mjs (render-quality.json). `remotion studio` and `remotion render` read this file.
Config.setEntryPoint("./src/index.ts");
Config.setVideoImageFormat("png");            // lossless frames: no JPEG blocks before the encoder
Config.setStillImageFormat("png");
Config.setPixelFormat("yuv420p");
Config.setCodec("h264");
Config.setCrf(Q.crf);                          // 14
// Remotion (like x264) rejects crf and videoBitrate together: one fixes the quality, the other the size.
// CRF 14 decides, and the 20M work as its ceiling.
Config.setEncodingMaxRate(Q.maxRate as `${number}M`);
Config.setEncodingBufferSize(Q.bufferSize as `${number}M`);
Config.setX264Preset("slow");
Config.setColorSpace("bt709");
Config.setChromiumOpenGlRenderer("swangle");
Config.setOverwriteOutput(true);
