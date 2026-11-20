const { execFileSync } = require('child_process');
const { imageSize } = require('./image-size');
const { MAX_WIDTH } = require('./optimize-image');

const MAX_THREADS_ASPECT_RATIO = 10;
const MAX_THREADS_IMAGE_BYTES = 8_000_000;

function validateThreadsJpeg(jpeg) {
  const { type, width, height } = imageSize(jpeg);
  if (type !== 'jpg' || jpeg.length > MAX_THREADS_IMAGE_BYTES) {
    throw new Error('Threads requires a JPEG of 8 MB or less.');
  }
  if (Math.max(width, height) / Math.min(width, height) > MAX_THREADS_ASPECT_RATIO) {
    throw new Error(`Threads cannot publish a ${width}×${height} image. The aspect ratio limit is 10:1.`);
  }
}

function generateJpeg(input) {
  const binaries = process.env.MAGICK_PATH ? [process.env.MAGICK_PATH] : ['magick', 'convert'];
  let lastError;

  for (const binary of binaries) {
    try {
      // Read one frame so animated inputs produce a still JPEG.
      const jpeg = execFileSync(binary, [
        '-[0]', '-auto-orient', '-background', 'white', '-alpha', 'remove', '-alpha', 'off',
        '-colorspace', 'sRGB', '-strip', '-resize', `${MAX_WIDTH}>`, '-quality', '85', 'jpg:-',
      ], { input, maxBuffer: 32 * 1024 * 1024 });
      const dimensions = imageSize(jpeg);
      if (dimensions.type !== 'jpg' || dimensions.width > MAX_WIDTH) {
        throw new Error('ImageMagick returned an invalid Threads JPEG.');
      }
      return jpeg;
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(`Could not generate the Threads JPEG: ${lastError.message}`);
}

module.exports = { generateJpeg, validateThreadsJpeg };
