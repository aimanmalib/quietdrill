// How loud a sound is, the way ears hear it: A-weighted level, loudest 125 ms (LAFmax). Values are relative, in dB(A).
// Plain JavaScript without imports, so the unit tests and the browser tests run the same ruler.

/** In-place radix-2 FFT. Length must be a power of two. */
function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(angle * k), wi = Math.sin(angle * k);
      for (let a = k; a < n; a += size) {
        const b = a + half;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

const aWeight = (hz) => {
  const f2 = Math.max(hz, 1e-6) ** 2;
  return (1.2589 * 12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
};

/** LAFmax of `samples` (one loop, repeated to fill the window). */
export function loudnessDb(samples, rate) {
  let n = 2;
  while (n < samples.length * 2) n *= 2;
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = samples[i % samples.length];
  fft(re, im, false);
  for (let i = 0; i < n; i++) {
    const w = aWeight((Math.min(i, n - i) * rate) / n) / n;
    re[i] *= w; im[i] *= w;
  }
  fft(re, im, true);
  const width = Math.round(0.125 * rate), edge = width; // skip the ends, where the loop is cut
  let sum = 0, max = 0;
  for (let i = edge; i < n - edge; i++) {
    sum += re[i] ** 2;
    if (i >= edge + width) {
      sum -= re[i - width] ** 2;
      max = Math.max(max, sum);
    }
  }
  return 10 * Math.log10(max / width);
}
