# Spoke Template

A generalized spoke repository template for the Signal Processing Zoo. Each spoke holds a category of techniques with deep-dive pages featuring D3.js visualizations, KaTeX math rendering, and tabbed content.

## Structure

```
spoke-template/
  manifest.json            Hub registry manifest for this spoke
  css/item.css             Shared styles for all item deep-dive pages
  js/shared-diagram.js     Unified D3 v7 diagram scaffold (scatter, lines, curves, bands, regions, splits, trees)
  js/shared-tabs.js        Tab switching, KaTeX init, and theme persistence
  techniques/
    _item-template/        Copy this folder for each new technique
      index.html           Deep-dive page with TODO markers
      js/data.js           Item-specific data, parameters, and prediction function
```

## Quick Start

1. Copy this entire `spoke-template/` directory as your new spoke repo.
2. Search for all `TODO(config)` comments and update:
   - `manifest.json` — repo ID, group, category, items array
   - `js/shared-diagram.js` — namespace (`window.SPZoo`)
   - `js/shared-tabs.js` — namespace and localStorage key
3. For each technique, copy `techniques/_item-template/` to `techniques/{technique-id}/` and fill in the TODO markers.

## Adding Techniques

1. Copy `techniques/_item-template/` to `techniques/{your-technique-id}/`.
2. Edit `techniques/{your-technique-id}/js/data.js` with the technique's data points, parameters, and prediction function.
3. Edit `techniques/{your-technique-id}/index.html`:
   - Update the title, description, hero section, and badges.
   - Write content for all five tabs (Overview, How It Works, Math, Code, References).
   - Wire up diagram control buttons and sliders.
4. Add the item to `manifest.json` in the `items` array.

## Customizing shared-diagram.js

The diagram module exposes both regression and classification primitives on `window.SPZoo.diagram`:

**Regression:** `drawPoints`, `drawFitLine`, `drawCurve`, `drawBand`, `drawResiduals`

**Classification:** `drawRegions`, `drawSplits`, `drawTree`

**Utilities:** `clear`, `resetZoom`, `showTooltip`, `hideTooltip`

All draw methods accept an `opts` object for color, opacity, duration, and other overrides.

## Testing Locally

Serve the spoke directory with any static server:

```bash
npx serve .
```

Then open `http://localhost:3000/techniques/{technique-id}/` in your browser.
