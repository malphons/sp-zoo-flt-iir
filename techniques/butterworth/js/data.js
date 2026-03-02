/* ============================================================
   Butterworth Filter — IIR lowpass filter data + computation
   Maximally flat magnitude response in the passband.
   Public API: config, params, generateSignal, butterworthMagnitude,
               computeFrequencyResponse, applyFilter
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

    /* ---------- Butterworth magnitude response ---------- */

    function butterworthMagnitude(f, fc, order) {
        if (fc <= 0) return 0;
        var ratio = f / fc;
        return 1.0 / Math.sqrt(1.0 + Math.pow(ratio, 2 * order));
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
            var mag = butterworthMagnitude(f, p.cutoffFreq, p.order);
            var dB = 20 * Math.log10(Math.max(mag, 1e-12));
            response[k] = dB;
        }
        return response;
    }

    /* ---------- Inline radix-2 FFT ---------- */

    function fft(re, im) {
        var N = re.length;
        /* Bit-reversal permutation */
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
        /* Cooley-Tukey butterfly */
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
        /* Conjugate */
        for (var i = 0; i < N; i++) im[i] = -im[i];
        fft(re, im);
        /* Conjugate and scale */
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

        /* Multiply by Butterworth magnitude response */
        var fs = p.fs;
        for (var k = 0; k < N; k++) {
            var f;
            if (k <= N / 2) {
                f = k * fs / N;
            } else {
                f = (N - k) * fs / N;
            }
            var H = butterworthMagnitude(f, p.cutoffFreq, p.order);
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
        butterworthMagnitude: butterworthMagnitude,
        computeFrequencyResponse: computeFrequencyResponse,
        applyFilter: applyFilter
    };
})();
