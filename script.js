let combinedChart;
let allData = {}; // Store all generated data for different periods

// Function to generate simulated data for a given number of days
function generateSimulatedData(startValue, days, volatility = 0.01) {
    const data = [];
    const labels = [];
    let currentValue = startValue;

    for (let i = 0; i < days; i++) {
        // Generate a date label for better realism
        const date = new Date();
        // Subtract days to go back in time, then add 'i' to move forward
        date.setDate(date.getDate() - (days - 1 - i));
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));

        currentValue += (Math.random() - 0.5) * startValue * volatility;
        if (currentValue < startValue * 0.1) currentValue = startValue * 0.1; // Prevent going too low
        data.push(parseFloat(currentValue.toFixed(2)));
    }
    return { labels, data };
}

// Function to normalize data to percentage change from the first value
function normalizeToPercentageChange(data) {
    if (data.length === 0) return [];
    const firstValue = data[0];
    if (firstValue === 0) return data.map(() => 0); // Avoid division by zero
    return data.map(value => ((value - firstValue) / firstValue) * 100);
}

// Function to normalize data to a Base-X scale (e.g., Base-2000)
function normalizeToBase(data, base = 2000) {
    if (data.length === 0) return [];
    const firstValue = data[0];
    if (firstValue === 0) return data.map(() => 0); // Avoid division by zero
    return data.map(value => (value / firstValue) * base);
}

// Define colors for each dataset
const datasetColors = {
    gold: 'rgb(255, 205, 86)',
    oil: 'rgb(75, 192, 192)',
    sp500: 'rgb(54, 162, 235)',
    nasdaq: 'rgb(153, 102, 255)',
    dollarIndex: 'rgb(255, 99, 132)'
};

// Initial setup and chart creation
document.addEventListener('DOMContentLoaded', () => {
    const ctx = document.getElementById('combinedChart').getContext('2d');

    // Generate a sufficiently long dataset (e.g., for 50 years ~ 12500 trading days)
    const maxDays = 12500; // Represents roughly 50 years of trading days
    allData.gold = generateSimulatedData(1950, maxDays, 0.005);
    allData.oil = generateSimulatedData(80, maxDays, 0.02);
    allData.sp500 = generateSimulatedData(4500, maxDays, 0.008);
    allData.nasdaq = generateSimulatedData(14000, maxDays, 0.01);
    allData.dollarIndex = generateSimulatedData(104, maxDays, 0.003);

    // Initial chart creation (default to 1 year - 250 days)
    combinedChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { display: false }
                },
                y: {
                    beginAtZero: false,
                    grid: { color: 'rgba(200, 200, 200, 0.2)' },
                    ticks: {
                        callback: function(value, index, values) {
                            const normalizationType = document.getElementById('normalizationType').value;
                            if (normalizationType === 'percent') {
                                return `${value.toFixed(2)}%`;
                            } else if (normalizationType === 'base2000') {
                                return value.toFixed(0);
                            }
                            return value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        boxWidth: 20,
                        padding: 20
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            const label = context.dataset.label || '';
                            const value = context.parsed.y;
                            const normalizationType = document.getElementById('normalizationType').value;
                            if (normalizationType === 'percent') {
                                return `${label}: ${value.toFixed(2)}%`;
                            } else if (normalizationType === 'base2000') {
                                return `${label}: ${value.toFixed(0)}`;
                            }
                            return `${label}: ${value.toLocaleString()}`;
                        }
                    }
                }
            }
        }
    });

    // Event Listeners for Checkboxes
    document.getElementById('toggleGold').addEventListener('change', updateChart);
    document.getElementById('toggleOil').addEventListener('change', updateChart);
    document.getElementById('toggleSP500').addEventListener('change', updateChart);
    document.getElementById('toggleNasdaq').addEventListener('change', updateChart);
    document.getElementById('toggleDollarIndex').addEventListener('change', updateChart);
    
    // Event Listener for Normalization Type Select
    document.getElementById('normalizationType').addEventListener('change', updateChart);

    // Event Listeners for Period Buttons
    document.querySelectorAll('.period-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            // Remove active class from all buttons
            document.querySelectorAll('.period-btn').forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            e.target.classList.add('active');
            updateChart(); // Redraw chart with new period
        });
    });

    // Initial chart draw
    updateChart();
});

function updateChart() {
    const selectedPeriodBtn = document.querySelector('.period-btn.active');
    // Default to 1 year (250 days) if no button is active (shouldn't happen with active class logic)
    const periodDays = selectedPeriodBtn ? parseInt(selectedPeriodBtn.dataset.period) : 250;

    const normalizationType = document.getElementById('normalizationType').value;
    const multiplyFactorsDiv = document.getElementById('multiplyFactors');
    multiplyFactorsDiv.innerHTML = ''; // Clear previous factors

    const datasets = [];
    let commonLabels = [];

    // Helper to add dataset if checked
    const addDataset = (id, label, rawAllData, color) => {
        if (document.getElementById(id).checked) {
            // Slice the raw data for the current period
            const slicedRawData = rawAllData.data.slice(-periodDays);
            const firstValueInPeriod = slicedRawData.length > 0 ? slicedRawData[0] : 0;

            let dataToUse = slicedRawData;
            let multiplyFactor = null;

            if (normalizationType === 'percent') {
                dataToUse = normalizeToPercentageChange(slicedRawData);
            } else if (normalizationType === 'base2000') {
                dataToUse = normalizeToBase(slicedRawData, 2000);
                if (firstValueInPeriod !== 0) {
                    multiplyFactor = (firstValueInPeriod / 2000).toFixed(2); // Factor to get original value from scaled 2000 base
                }
            }
            
            // Ensure labels are consistent across datasets (take from the first one added)
            if (commonLabels.length === 0) {
                // Only slice labels once for the period
                const allLabels = rawAllData.labels; // Labels are common, pick any
                commonLabels = allLabels.slice(-periodDays);
            }

            datasets.push({
                label: label,
                data: dataToUse,
                borderColor: color,
                backgroundColor: 'rgba(0, 0, 0, 0)',
                borderWidth: 2,
                pointRadius: 1,
                hidden: false
            });

            if (normalizationType === 'base2000' && multiplyFactor !== null) {
                multiplyFactorsDiv.innerHTML += `<div><strong>${label}:</strong> Multiply by ${multiplyFactor}</div>`;
            }
        }
    };

    addDataset('toggleGold', 'Gold (XAUUSD)', allData.gold, datasetColors.gold);
    addDataset('toggleOil', 'Oil (Brent Crude)', allData.oil, datasetColors.oil);
    addDataset('toggleSP500', 'S&P 500', allData.sp500, datasetColors.sp500);
    addDataset('toggleNasdaq', 'Nasdaq Composite', allData.nasdaq, datasetColors.nasdaq);
    addDataset('toggleDollarIndex', 'US Dollar Index (DXY)', allData.dollarIndex, datasetColors.dollarIndex);

    combinedChart.data.labels = commonLabels;
    combinedChart.data.datasets = datasets;
    combinedChart.update();

    // Ensure multiply factors are only shown when in base2000 mode and there are active datasets
    if (normalizationType !== 'base2000' || datasets.length === 0) {
        multiplyFactorsDiv.innerHTML = '';
    }
}
