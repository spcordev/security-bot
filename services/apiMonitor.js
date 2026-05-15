let totalRequests = 0;

let urlScans = 0;

let fileScans = 0;

// ======================================
// ADD REQUEST
// ======================================

function addRequest() {

    totalRequests++;
}

// ======================================
// ADD URL SCAN
// ======================================

function addUrlScan() {

    urlScans++;
}

// ======================================
// ADD FILE SCAN
// ======================================

function addFileScan() {

    fileScans++;
}

// ======================================
// GET STATS
// ======================================

function getStats() {

    return {

        totalRequests,

        urlScans,

        fileScans
    };
}

module.exports = {

    addRequest,

    addUrlScan,

    addFileScan,

    getStats
};