/* ============================================================
   Bessel Filter — IIR lowpass with maximally flat group delay
   Preserves waveform shape in the time domain.
   Public API: config, params, generateSignal, besselPoly,
               besselMagnitude, computeFrequencyResponse,
               computeGroupDelay, applyFilter
   ============================================================ */
window.SPZoo = window.SPZoo || {};
window.SPZoo.itemData = (function () {
    'use strict';

    var params = {
        N: 256,
        fs: 256,
        freq1: 5,
        freq2: 40,
        amp1: 1.0,
        amp2: 0.8,
        cutoffFreq: 20,
        order: 4
    };

    var config = {
        width: 800,
        height: 560,
        accentColor: '#56d364',
        timeDomainX: [0, 1],
        timeDomainY: [-2.5, 2.5],
        freqDomainX: [0, 128],
        freqDomainY: [-80, 5],
        timeXLabel: 'Time (s)',
        timeYLabel: 'Amplitude',
        freqXLabel: 'Frequency (Hz)',
        freqYLabel: 'Magnitude (dB)'
    };

    /* ---------- Signal generation ---------- */

    function generateSignal(p) {
        p = p || params;
        var N = p.N;
        var fs = p.fs;
        var samples = new Array(N);
        for (var n = 0; n < N; n++) {
            var t = n / fs;
            samples[n] = p.amp1 * Math.sin(2 * Math.PI * p.freq1 * t)
                       + p.amp2 * Math.sin(2 * Math.PI * p.freq2 * t);
        }
        return samples;
    }

    /* ---------- Reverse Bessel polynomial coefficients ----------
       B_n(s) = sum_{k=0}^{n} a_k * s^k
       Recurrence: B_n(s) = (2n-1)*B_{n-1}(s) + s^2*B_{n-2}(s)
       Returns array of coefficients [a_0, a_1, ..., a_n].
    */

    function besselPoly(n) {
        if (n === 0) return [1];
        if (n === 1) return [1, 1];
        var b_prev2 = [1];       /* B_0 coefficients */
        var b_prev1 = [1, 1];    /* B_1 coefficients */
        var b_n;
        for (var i = 2; i <= n; i++) {
            var factor = 2 * i - 1;
            /* (2i-1) * B_{i-1}  */
            b_n = new Array(i + 1);
            for (var k = 0; k <= i; k++) b_n[k] = 0;

            for (var k = 0; k < b_prev1.length; k++) {
                b_n[k] += factor * b_prev1[k];
            }
            /* s^2 * B_{i-2} — shift coefficients up by 2 */
            for (var k = 0; k < b_prev2.length; k++) {
                b_n[k + 2] += b_prev2[k];
            }
            b_prev2 = b_prev1;
            b_prev1 = b_n;
        }
        return b_n;
    }

    /* ---------- Evaluate polynomial at complex value s = j*omega ----------
       coeffs: [a_0, a_1, ..., a_n]
       Returns { re, im } of B_n(j*omega).
    */

    function evalPolyAtJw(coeffs, omega) {
        var re = 0;
        var im = 0;
        /* (j*omega)^k: powers cycle as 1, j*w, -w^2, -j*w^3, w^4, ... */
        var wPow = 1;  /* omega^k */
        for (var k = 0; k < coeffs.length; k++) {
            var mod4 = k % 4;
            if (mod4 === 0)      { re += coeffs[k] * wPow; }
            else if (mod4 === 1) { im += coeffs[k] * wPow; }
            else if (mod4 === 2) { re -= coeffs[k] * wPow; }
            else                 { im -= coeffs[k] * wPow; }
            wPow *= omega;
        }
        return { re: re, im: im };
    }

    /* ---------- Bessel magnitude response ---------- */

    function besselMagnitude(f, fc, order) {
        if (fc <= 0) return 0;
        var coeffs = besselPoly(order);
        var b0 = coeffs[0]; /* B_n(0) = a_0 */
        var omega = 2 * Math.PI * f / (2 * Math.PI * fc); /* normalized: f/fc */
        /* For proper normalization, scale so -3 dB is near fc.
           Use the standard normalization: omega_norm = omega * besselNormFactor */
        var val = evalPolyAtJw(coeffs, omega);
        var mag = Math.sqrt(val.re * val.re + val.im * val.im);
        if (mag === 0) return 0;
        return b0 / mag;
    }

    /* ---------- Frequency response in dB ---------- */

    function computeFrequencyResponse(p, nfft) {
        p = p || params;
        nfft = nfft || p.N;
        var half = Math.floor(nfft / 2);
        var response = new Array(half);
        var fs = p.fs;
        for (var k = 0; k < half; k++) {
            var f = k * fs / nfft;
            var mag = besselMagnitude(f, p.cutoffFreq, p.order);
            var dB = 20 * Math.log10(Math.max(mag, 1e-12));
            response[k] = dB;
        }
        return response;
    }

    /* ---------- Group delay via numerical phase differentiation ---------- */

    function computeGroupDelay(p, nfft) {
        p = p || params;
        nfft = nfft || p.N;
        var half = Math.floor(nfft / 2);
        var fs = p.fs;
        var coeffs = besselPoly(p.order);
        var df = fs / nfft;
        var delay = new Array(half);

        /* Compute unwrapped phase at each frequency bin */
        var phase = new Array(half);
        for (var k = 0; k < half; k++) {
            var f = k * fs / nfft;
            var omega = f / p.cutoffFreq;
            var val = evalPolyAtJw(coeffs, omega);
            phase[k] = -Math.atan2(val.im, val.re);
        }

        /* Unwrap phase */
        for (var k = 1; k < half; k++) {
            var diff = phase[k] - phase[k - 1];
            while (diff > Math.PI)  { diff -= 2 * Math.PI; }
            while (diff < -Math.PI) { diff += 2 * Math.PI; }
            phase[k] = phase[k - 1] + diff;
        }

        /* Numerical differentiation: group delay = -d(phase)/d(omega) */
        delay[0] = 0;
        for (var k = 1; k < half; k++) {
            var dPhase = phase[k] - phase[k - 1];
            var dOmega = 2 * Math.PI * df;
            delay[k] = -dPhase / dOmega;
        }
        return delay;
    }

    /* ---------- Inline radix-2 FFT ---------- */

    function fft(re, im) {
        var N = re.length;
        var bits = Math.round(Math.log(N) / Math.log(2));
        for (var i = 0; i < N; i++) {
            var j = 0;
            for (var b = 0; b < bits; b++) {
                j = (j << 1) | ((i >> b) & 1);
            }
            if (j > i) {
                var tmpR = re[i]; re[i] = re[j]; re[j] = tmpR;
                var tmpI = im[i]; im[i] = im[j]; im[j] = tmpI;
            }
        }
        for (var size = 2; size <= N; size *= 2) {
            var halfSize = size / 2;
            var angle = -2 * Math.PI / size;
            for (var k = 0; k < N; k += size) {
                for (var m = 0; m < halfSize; m++) {
                    var cos = Math.cos(angle * m);
                    var sin = Math.sin(angle * m);
                    var tR = cos * re[k + m + halfSize] - sin * im[k + m + halfSize];
                    var tI = sin * re[k + m + halfSize] + cos * im[k + m + halfSize];
                    re[k + m + halfSize] = re[k + m] - tR;
                    im[k + m + halfSize] = im[k + m] - tI;
                    re[k + m] += tR;
                    im[k + m] += tI;
                }
            }
        }
    }

    function ifft(re, im) {
        var N = re.length;
        for (var i = 0; i < N; i++) im[i] = -im[i];
        fft(re, im);
        for (var i = 0; i < N; i++) {
            re[i] /= N;
            im[i] = -im[i] / N;
        }
    }

    /* ---------- Frequency-domain filtering ---------- */

    function applyFilter(samples, p) {
        p = p || params;
        var N = samples.length;
        var re = new Array(N);
        var im = new Array(N);
        for (var i = 0; i < N; i++) {
            re[i] = samples[i];
            im[i] = 0;
        }
        fft(re, im);

        var fs = p.fs;
        for (var k = 0; k < N; k++) {
            var f;
            if (k <= N / 2) {
                f = k * fs / N;
            } else {
                f = (N - k) * fs / N;
            }
            var H = besselMagnitude(f, p.cutoffFreq, p.order);
            re[k] *= H;
            im[k] *= H;
        }

        ifft(re, im);
        return re;
    }

    /* ---------- Public API ---------- */

    return {
        config: config,
        params: params,
        generateSignal: generateSignal,
        besselPoly: besselPoly,
        besselMagnitude: besselMagnitude,
        computeFrequencyResponse: computeFrequencyResponse,
        computeGroupDelay: computeGroupDelay,
        applyFilter: applyFilter
    };
})();
