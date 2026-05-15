function calculateRisk(detections) {

    if (detections === 0) {

        return {
            level: 'SAFE',
            color: '#1F8B4C'
        };
    }

    if (detections <= 3) {

        return {
            level: 'LOW',
            color: '#C2A200'
        };
    }

    if (detections <= 7) {

        return {
            level: 'MEDIUM',
            color: '#D97B00'
        };
    }

    if (detections <= 15) {

        return {
            level: 'HIGH',
            color: '#A32929'
        };
    }

    return {
        level: 'CRITICAL',
        color: '#5B1E1E'
    };
}

module.exports = {
    calculateRisk
};