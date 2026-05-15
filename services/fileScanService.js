const axios = require('axios');

const fs = require('fs');

const crypto = require('crypto');

const FormData = require('form-data');

const API_KEY =
    process.env.VIRUSTOTAL_API_KEY;

// ======================================
// SHA256
// ======================================

function getFileHash(filePath) {

    const fileBuffer =
        fs.readFileSync(filePath);

    return crypto

        .createHash('sha256')

        .update(fileBuffer)

        .digest('hex');
}

// ======================================
// LARGE FILE URL
// ======================================

async function getUploadUrl() {

    try {

        const response = await axios.get(

            'https://www.virustotal.com/api/v3/files/upload_url',

            {
                headers: {
                    'x-apikey': API_KEY
                }
            }
        );

        return response.data.data;

    } catch (error) {

        console.log(
            '\n===== GET UPLOAD URL ERROR =====\n'
        );

        console.log(
            error.response?.data || error.message
        );

        return null;
    }
}

// ======================================
// UPLOAD FILE
// ======================================

async function uploadFile(filePath) {

    try {

        const sha256 =
            getFileHash(filePath);

        const stats =
            fs.statSync(filePath);

        const fileSizeMB =
            stats.size / 1024 / 1024;

        let uploadUrl =
            'https://www.virustotal.com/api/v3/files';

        // large files
        if (fileSizeMB > 32) {

            const largeUploadUrl =
                await getUploadUrl();

            if (!largeUploadUrl) {

                return null;
            }

            uploadUrl = largeUploadUrl;
        }

        const form = new FormData();

        form.append(
            'file',
            fs.createReadStream(filePath)
        );

        const response = await axios.post(

            uploadUrl,

            form,

            {
                maxBodyLength: Infinity,

                headers: {

                    ...form.getHeaders(),

                    'x-apikey': API_KEY
                }
            }
        );

        return {

            analysisId:
                response.data.data.id,

            sha256
        };

    } catch (error) {

        console.log(
            '\n===== FILE UPLOAD ERROR =====\n'
        );

        console.log(
            error.response?.data || error.message
        );

        // already submitted
        if (

            error.response?.data?.error
                ?.code ===
            'AlreadySubmittedError'

        ) {

            return {

                analysisId: null,

                sha256:
                    getFileHash(filePath)
            };
        }

        return null;
    }
}

// ======================================
// WAIT ANALYSIS
// ======================================

async function waitForCompletion(
    analysisId
) {

    // já existe no VT
    if (!analysisId) {

        return true;
    }

    try {

        // 5 minutos
        for (let i = 0; i < 150; i++) {

            const response =
                await axios.get(

                    `https://www.virustotal.com/api/v3/analyses/${analysisId}`,

                    {
                        headers: {
                            'x-apikey': API_KEY
                        }
                    }
                );

            const status =
                response.data
                    .data
                    .attributes
                    .status;

            console.log(
                `VT STATUS: ${status}`
            );

            if (status === 'completed') {

                return true;
            }

            // 2 segundos
            await new Promise(resolve =>
                setTimeout(resolve, 2000)
            );
        }

        return false;

    } catch (error) {

        console.log(
            '\n===== WAIT ERROR =====\n'
        );

        console.log(
            error.response?.data || error.message
        );

        return false;
    }
}

// ======================================
// FINAL REPORT
// ======================================

async function getFinalFileAnalysis(
    sha256
) {

    try {

        const response =
            await axios.get(

                `https://www.virustotal.com/api/v3/files/${sha256}`,

                {
                    headers: {
                        'x-apikey': API_KEY
                    }
                }
            );

        return response.data;

    } catch (error) {

        console.log(
            '\n===== FINAL REPORT ERROR =====\n'
        );

        console.log(
            error.response?.data || error.message
        );

        return null;
    }
}

module.exports = {

    uploadFile,

    waitForCompletion,

    getFinalFileAnalysis
};