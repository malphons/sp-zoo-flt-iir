/* ============================================================
   Item Data — TODO: Replace with your item's data
   ============================================================ */
window.SPZoo = window.SPZoo || {};
window.SPZoo.itemData = {
    config: {
        width: 800,
        height: 380,
        xDomain: [0, 10],
        yDomain: [0, 10],
        accentColor: '#58a6ff',
        xLabel: 'X Axis',
        yLabel: 'Y Axis'
    },

    // Sample data points — replace with your item's data
    points: [
        { x: 1, y: 2.1 },
        { x: 2, y: 3.8 },
        { x: 3, y: 5.2 },
        { x: 4, y: 6.9 },
        { x: 5, y: 8.1 },
        { x: 6, y: 9.3 },
        { x: 7, y: 11.2 },
        { x: 8, y: 12.5 }
    ],

    // Model/algorithm parameters — customize per item
    params: {
        slope: 1.5,
        intercept: 0.8
    },

    // Optional statistics
    stats: {},

    // Prediction function — customize per item
    predict: function (x) {
        return this.params.slope * x + this.params.intercept;
    }
};
