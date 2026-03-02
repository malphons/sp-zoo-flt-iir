/* ============================================================
   SP Zoo — Filter Diagram Engine (D3 v7)
   Dual-panel: Time-domain waveform + Frequency Response
   Extends the Fourier diagram engine with filtered-signal
   overlay and frequency-response line plot.
   ============================================================ */
(function () {
    "use strict";

    /* ---------- State ---------- */
    var svg, gTime, gFreq, width, height;
    var xScaleTime, yScaleTime, xScaleFreq, yScaleFreq;
    var zoom, config = {};
    var margin = { top: 20, right: 30, bottom: 40, left: 55 };
    var panelGap = 30;
    var timeHeight, freqHeight;

    /* ---------- init ---------- */
    function init(containerSelector, cfg) {
        config = cfg || {};
        var container = document.querySelector(containerSelector);
        if (!container) return;

        width  = config.width  || container.clientWidth || 800;
        height = config.height || 560;
        timeHeight = Math.floor((height - panelGap) / 2);
        freqHeight = height - timeHeight - panelGap;

        svg = d3.select(containerSelector)
            .append("svg")
            .attr("viewBox", "0 0 " + width + " " + height)
            .attr("preserveAspectRatio", "xMidYMid meet")
            .style("width", "100%")
            .style("max-height", height + "px");

        var axisColor = getComputedStyle(document.documentElement)
            .getPropertyValue("--text-muted") || "#6e7681";

        /* ---- Time-domain panel (top) ---- */
        var timeDomainX = config.timeDomainX || [0, 1];
        var timeDomainY = config.timeDomainY || [-1.5, 1.5];

        xScaleTime = d3.scaleLinear().domain(timeDomainX)
            .range([margin.left, width - margin.right]);
        yScaleTime = d3.scaleLinear().domain(timeDomainY)
            .range([timeHeight - margin.bottom, margin.top]);

        /* Clip path for time panel */
        svg.append("defs").append("clipPath").attr("id", "clip-time")
            .append("rect")
            .attr("x", margin.left).attr("y", margin.top)
            .attr("width", width - margin.left - margin.right)
            .attr("height", timeHeight - margin.top - margin.bottom);

        gTime = svg.append("g").attr("clip-path", "url(#clip-time)");

        /* Time panel grid */
        svg.append("g")
            .attr("transform", "translate(0," + (timeHeight - margin.bottom) + ")")
            .call(d3.axisBottom(xScaleTime).ticks(8).tickSize(-(timeHeight - margin.top - margin.bottom)).tickFormat(""))
            .attr("opacity", 0.08).select(".domain").remove();

        svg.append("g")
            .attr("transform", "translate(" + margin.left + ",0)")
            .call(d3.axisLeft(yScaleTime).ticks(6).tickSize(-(width - margin.left - margin.right)).tickFormat(""))
            .attr("opacity", 0.08).select(".domain").remove();

        /* Time panel axes */
        svg.append("g").attr("class", "x-axis-time")
            .attr("transform", "translate(0," + (timeHeight - margin.bottom) + ")")
            .call(d3.axisBottom(xScaleTime).ticks(8))
            .selectAll("text,line,path").attr("stroke", axisColor).attr("fill", axisColor);

        svg.append("g").attr("class", "y-axis-time")
            .attr("transform", "translate(" + margin.left + ",0)")
            .call(d3.axisLeft(yScaleTime).ticks(6))
            .selectAll("text,line,path").attr("stroke", axisColor).attr("fill", axisColor);

        /* Time panel labels */
        var timeXLabel = config.timeXLabel || "Time (s)";
        var timeYLabel = config.timeYLabel || "Amplitude";
        svg.append("text")
            .attr("x", width / 2).attr("y", timeHeight - 2)
            .attr("text-anchor", "middle").attr("fill", axisColor).attr("font-size", "11px")
            .text(timeXLabel);
        svg.append("text")
            .attr("x", -(timeHeight / 2)).attr("y", 14)
            .attr("transform", "rotate(-90)").attr("text-anchor", "middle")
            .attr("fill", axisColor).attr("font-size", "11px")
            .text(timeYLabel);

        /* Panel label */
        svg.append("text")
            .attr("x", margin.left + 6).attr("y", margin.top + 14)
            .attr("fill", axisColor).attr("font-size", "10px").attr("font-weight", "600")
            .attr("opacity", 0.5).text("TIME DOMAIN");

        /* ---- Frequency-response panel (bottom) ---- */
        var freqOffsetY = timeHeight + panelGap;
        var freqDomainX = config.freqDomainX || [0, 64];
        var freqDomainY = config.freqDomainY || [-60, 5];

        xScaleFreq = d3.scaleLinear().domain(freqDomainX)
            .range([margin.left, width - margin.right]);
        yScaleFreq = d3.scaleLinear().domain(freqDomainY)
            .range([freqOffsetY + freqHeight - margin.bottom, freqOffsetY + margin.top]);

        /* Clip path for freq panel */
        svg.select("defs").append("clipPath").attr("id", "clip-freq")
            .append("rect")
            .attr("x", margin.left).attr("y", freqOffsetY + margin.top)
            .attr("width", width - margin.left - margin.right)
            .attr("height", freqHeight - margin.top - margin.bottom);

        gFreq = svg.append("g").attr("clip-path", "url(#clip-freq)");

        /* Freq panel grid */
        svg.append("g")
            .attr("transform", "translate(0," + (freqOffsetY + freqHeight - margin.bottom) + ")")
            .call(d3.axisBottom(xScaleFreq).ticks(8).tickSize(-(freqHeight - margin.top - margin.bottom)).tickFormat(""))
            .attr("opacity", 0.08).select(".domain").remove();

        svg.append("g")
            .attr("transform", "translate(" + margin.left + "," + freqOffsetY + ")")
            .call(d3.axisLeft(d3.scaleLinear().domain(freqDomainY).range([freqHeight - margin.bottom, margin.top])).ticks(6)
                .tickSize(-(width - margin.left - margin.right)).tickFormat(""))
            .attr("opacity", 0.08).select(".domain").remove();

        /* Freq panel axes */
        svg.append("g").attr("class", "x-axis-freq")
            .attr("transform", "translate(0," + (freqOffsetY + freqHeight - margin.bottom) + ")")
            .call(d3.axisBottom(xScaleFreq).ticks(8))
            .selectAll("text,line,path").attr("stroke", axisColor).attr("fill", axisColor);

        svg.append("g").attr("class", "y-axis-freq")
            .attr("transform", "translate(" + margin.left + "," + freqOffsetY + ")")
            .call(d3.axisLeft(d3.scaleLinear().domain(freqDomainY).range([freqHeight - margin.bottom, margin.top])).ticks(6))
            .selectAll("text,line,path").attr("stroke", axisColor).attr("fill", axisColor);

        /* Freq panel labels */
        var freqXLabel = config.freqXLabel || "Frequency (Hz)";
        var freqYLabel = config.freqYLabel || "Magnitude (dB)";
        svg.append("text")
            .attr("x", width / 2).attr("y", freqOffsetY + freqHeight - 2)
            .attr("text-anchor", "middle").attr("fill", axisColor).attr("font-size", "11px")
            .text(freqXLabel);
        svg.append("text")
            .attr("x", -(freqOffsetY + freqHeight / 2)).attr("y", 14)
            .attr("transform", "rotate(-90)").attr("text-anchor", "middle")
            .attr("fill", axisColor).attr("font-size", "11px")
            .text(freqYLabel);

        /* Panel label */
        svg.append("text")
            .attr("x", margin.left + 6).attr("y", freqOffsetY + margin.top + 14)
            .attr("fill", axisColor).attr("font-size", "10px").attr("font-weight", "600")
            .attr("opacity", 0.5).text("FREQUENCY RESPONSE");

        /* Zoom on time panel */
        zoom = d3.zoom()
            .scaleExtent([0.5, 5])
            .on("zoom", function (event) {
                gTime.attr("transform", event.transform);
            });
        svg.call(zoom);
    }

    /* ---------- drawWaveform ---------- */
    function drawWaveform(samples, opts) {
        opts = opts || {};
        gTime.selectAll(".waveform").remove();
        var color = opts.color || config.accentColor || "#58a6ff";
        var dt = (xScaleTime.domain()[1] - xScaleTime.domain()[0]) / samples.length;

        var lineGen = d3.line()
            .x(function (d, i) { return xScaleTime(xScaleTime.domain()[0] + i * dt); })
            .y(function (d) { return yScaleTime(d); })
            .curve(d3.curveLinear);

        var path = gTime.append("path")
            .attr("class", "waveform")
            .attr("d", lineGen(samples))
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", opts.width || 1.8)
            .attr("opacity", 0);

        path.transition().duration(opts.duration || 400).attr("opacity", opts.opacity || 0.9);
    }

    /* ---------- drawFilteredSignal ---------- */
    function drawFilteredSignal(samples, opts) {
        opts = opts || {};
        gTime.selectAll(".filtered-signal").remove();
        var color = opts.color || "#3fb950";
        var dt = (xScaleTime.domain()[1] - xScaleTime.domain()[0]) / samples.length;

        var lineGen = d3.line()
            .x(function (d, i) { return xScaleTime(xScaleTime.domain()[0] + i * dt); })
            .y(function (d) { return yScaleTime(d); })
            .curve(d3.curveLinear);

        var path = gTime.append("path")
            .attr("class", "filtered-signal")
            .attr("d", lineGen(samples))
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", opts.width || 1.8)
            .attr("opacity", 0);

        path.transition().duration(opts.duration || 400).attr("opacity", opts.opacity || 0.9);
    }

    /* ---------- drawSpectrum ---------- */
    function drawSpectrum(bins, opts) {
        opts = opts || {};
        gFreq.selectAll(".spectrum-bar, .spectrum-line").remove();
        var color = opts.color || config.accentColor || "#58a6ff";

        if (opts.lineMode) {
            var df = (xScaleFreq.domain()[1] - xScaleFreq.domain()[0]) / bins.length;
            var lineGen = d3.line()
                .x(function (d, i) { return xScaleFreq(xScaleFreq.domain()[0] + i * df); })
                .y(function (d) { return yScaleFreq(d); })
                .curve(d3.curveLinear);

            gFreq.append("path")
                .attr("class", "spectrum-line")
                .attr("d", lineGen(bins))
                .attr("fill", "none")
                .attr("stroke", color)
                .attr("stroke-width", opts.width || 1.8)
                .attr("opacity", opts.opacity || 0.9);
        } else {
            var freqRange = xScaleFreq.domain();
            var df = (freqRange[1] - freqRange[0]) / bins.length;
            var barW = Math.max(1, (width - margin.left - margin.right) / bins.length - 1);

            gFreq.selectAll(".spectrum-bar")
                .data(bins)
                .enter()
                .append("rect")
                .attr("class", "spectrum-bar")
                .attr("x", function (d, i) { return xScaleFreq(freqRange[0] + i * df); })
                .attr("y", function (d) { return yScaleFreq(d); })
                .attr("width", barW)
                .attr("height", function (d) { return yScaleFreq(0) - yScaleFreq(d); })
                .attr("fill", color)
                .attr("opacity", 0)
                .transition().duration(opts.duration || 400)
                .attr("opacity", opts.opacity || 0.75);
        }
    }

    /* ---------- drawFrequencyResponse ---------- */
    function drawFrequencyResponse(magDb, opts) {
        opts = opts || {};
        gFreq.selectAll(".freq-response").remove();
        var color = opts.color || config.accentColor || "#3fb950";
        var df = (xScaleFreq.domain()[1] - xScaleFreq.domain()[0]) / magDb.length;

        var lineGen = d3.line()
            .x(function (d, i) { return xScaleFreq(xScaleFreq.domain()[0] + i * df); })
            .y(function (d) { return yScaleFreq(d); })
            .curve(d3.curveLinear);

        var path = gFreq.append("path")
            .attr("class", "freq-response")
            .attr("d", lineGen(magDb))
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", opts.width || 2)
            .attr("opacity", 0);

        path.transition().duration(opts.duration || 400).attr("opacity", opts.opacity || 0.9);
    }

    /* ---------- drawWindow ---------- */
    function drawWindow(windowPts, opts) {
        opts = opts || {};
        gTime.selectAll(".window-overlay").remove();
        var color = opts.color || "#f0883e";
        var dt = (xScaleTime.domain()[1] - xScaleTime.domain()[0]) / windowPts.length;

        var lineGen = d3.line()
            .x(function (d, i) { return xScaleTime(xScaleTime.domain()[0] + i * dt); })
            .y(function (d) { return yScaleTime(d); })
            .curve(d3.curveLinear);

        gTime.append("path")
            .attr("class", "window-overlay")
            .attr("d", lineGen(windowPts))
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", opts.width || 1.5)
            .attr("stroke-dasharray", "6 3")
            .attr("opacity", opts.opacity || 0.7);
    }

    /* ---------- drawPhase ---------- */
    function drawPhase(bins, opts) {
        opts = opts || {};
        gFreq.selectAll(".phase-line").remove();
        var color = opts.color || "#f85149";
        var freqOffsetY = timeHeight + panelGap;
        var phaseScale = d3.scaleLinear()
            .domain([-Math.PI, Math.PI])
            .range([freqOffsetY + freqHeight - margin.bottom, freqOffsetY + margin.top]);

        var df = (xScaleFreq.domain()[1] - xScaleFreq.domain()[0]) / bins.length;

        var lineGen = d3.line()
            .x(function (d, i) { return xScaleFreq(xScaleFreq.domain()[0] + i * df); })
            .y(function (d) { return phaseScale(d); })
            .curve(d3.curveLinear);

        gFreq.append("path")
            .attr("class", "phase-line")
            .attr("d", lineGen(bins))
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", opts.width || 1.2)
            .attr("opacity", opts.opacity || 0.6);
    }

    /* ---------- drawSpectrogram ---------- */
    function drawSpectrogram(frames, opts) {
        opts = opts || {};
        gFreq.selectAll(".spectrogram-tile, .spectrum-bar, .spectrum-line").remove();

        var freqOffsetY = timeHeight + panelGap;
        var plotW = width - margin.left - margin.right;
        var plotH = freqHeight - margin.top - margin.bottom;
        var numFrames = frames.length;
        if (numFrames === 0) return;
        var numBins = frames[0].length;
        var tileW = plotW / numFrames;
        var tileH = plotH / numBins;

        var colorScale = opts.colorScale || d3.interpolateInferno;

        /* Find max for normalization */
        var maxVal = 0;
        for (var f = 0; f < numFrames; f++) {
            for (var b = 0; b < numBins; b++) {
                if (frames[f][b] > maxVal) maxVal = frames[f][b];
            }
        }
        if (maxVal === 0) maxVal = 1;

        var tiles = [];
        for (var f = 0; f < numFrames; f++) {
            for (var b = 0; b < numBins; b++) {
                tiles.push({ f: f, b: b, val: frames[f][b] / maxVal });
            }
        }

        gFreq.selectAll(".spectrogram-tile")
            .data(tiles)
            .enter()
            .append("rect")
            .attr("class", "spectrogram-tile")
            .attr("x", function (d) { return margin.left + d.f * tileW; })
            .attr("y", function (d) { return freqOffsetY + margin.top + (numBins - 1 - d.b) * tileH; })
            .attr("width", tileW + 0.5)
            .attr("height", tileH + 0.5)
            .attr("fill", function (d) { return colorScale(d.val); })
            .attr("opacity", 0)
            .transition().duration(opts.duration || 300)
            .attr("opacity", 1);
    }

    /* ---------- drawWindowHighlight ---------- */
    function drawWindowHighlight(startSample, windowSize, totalSamples, opts) {
        opts = opts || {};
        gTime.selectAll(".window-highlight").remove();
        var color = opts.color || "#f0883e";
        var domain = xScaleTime.domain();
        var dt = (domain[1] - domain[0]) / totalSamples;
        var x1 = xScaleTime(domain[0] + startSample * dt);
        var x2 = xScaleTime(domain[0] + (startSample + windowSize) * dt);

        gTime.append("rect")
            .attr("class", "window-highlight")
            .attr("x", x1)
            .attr("y", yScaleTime.range()[1])
            .attr("width", x2 - x1)
            .attr("height", yScaleTime.range()[0] - yScaleTime.range()[1])
            .attr("fill", color)
            .attr("opacity", opts.opacity || 0.15)
            .attr("rx", 2);
    }

    /* ---- Tooltip ---- */
    var tooltipEl = null;
    function showTooltip(event, text) {
        if (!tooltipEl) {
            tooltipEl = document.createElement("div");
            tooltipEl.style.cssText =
                "position:fixed;padding:6px 10px;background:rgba(0,0,0,.85);" +
                "color:#fff;font-size:12px;border-radius:4px;pointer-events:none;z-index:999;";
            document.body.appendChild(tooltipEl);
        }
        tooltipEl.textContent = text;
        tooltipEl.style.left = event.clientX + 12 + "px";
        tooltipEl.style.top = event.clientY - 28 + "px";
        tooltipEl.style.display = "block";
    }
    function hideTooltip() { if (tooltipEl) tooltipEl.style.display = "none"; }

    /* ---- Clear & Reset ---- */
    function clear() { clearTime(); clearFreq(); }
    function clearTime() {
        if (gTime) gTime.selectAll(".waveform, .filtered-signal, .window-overlay, .window-highlight").remove();
    }
    function clearFreq() {
        if (gFreq) gFreq.selectAll(".spectrum-bar, .spectrum-line, .freq-response, .phase-line, .spectrogram-tile").remove();
    }
    function resetZoom() {
        if (svg && zoom) svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
    }

    /* ---- Public API ---- */
    window.SPZoo = window.SPZoo || {};
    window.SPZoo.diagram = {
        init: init,
        drawWaveform: drawWaveform,
        drawFilteredSignal: drawFilteredSignal,
        drawSpectrum: drawSpectrum,
        drawFrequencyResponse: drawFrequencyResponse,
        drawWindow: drawWindow,
        drawPhase: drawPhase,
        drawSpectrogram: drawSpectrogram,
        drawWindowHighlight: drawWindowHighlight,
        clear: clear,
        clearTime: clearTime,
        clearFreq: clearFreq,
        resetZoom: resetZoom,
        showTooltip: showTooltip,
        hideTooltip: hideTooltip,
        getScales: function () {
            return { timeX: xScaleTime, timeY: yScaleTime, freqX: xScaleFreq, freqY: yScaleFreq };
        },
        getSvg: function () { return svg; },
        getTimeGroup: function () { return gTime; },
        getFreqGroup: function () { return gFreq; }
    };
})();
