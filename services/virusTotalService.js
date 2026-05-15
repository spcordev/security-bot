const axios = require('axios');

const API_KEY = process.env.VIRUSTOTAL_API_KEY;

// enviar URL
async function scanUrl(url) {

    try {

        const response = await axios.post(

            'https://www.virustotal.com/api/v3/urls',

            new URLSearchParams({
                url: url
            }),

            {
                headers: {
                    'x-apikey': API_KEY,
                    'Content-Type':
                        'application/x-www-form-urlencoded'
                }
            }
        );

        return response.data.data.id;

    } catch (error) {

        console.log('\n===== ERRO URL =====\n');

        console.log(
            error.response?.data || error.message
        );

        return null;
    }
}

// pegar análise FINAL
async function getFinalAnalysis(analysisId) {

    try {

        let completed = false;

        let analysisData = null;

        // tentar até 15 vezes
        for (let i = 0; i < 15; i++) {

            const response = await axios.get(

                `https://www.virustotal.com/api/v3/analyses/${analysisId}`,

                {
                    headers: {
                        'x-apikey': API_KEY
                    }
                }
            );

            analysisData = response.data;

            const status =
                analysisData.data.attributes.status;

            // terminou
            if (status === 'completed') {

                completed = true;

                break;
            }

            // esperar 2 segundos
            await new Promise(resolve =>
                setTimeout(resolve, 2000)
            );
        }

        if (!completed) {

            console.log(
                'Análise demorou demais.'
            );

            return null;
        }

        return analysisData;

    } catch (error) {

        console.log(
            '\n===== ERRO ANÁLISE =====\n'
        );

        console.log(
            error.response?.data || error.message
        );

        return null;
    }
}

module.exports = {
    scanUrl,
    getFinalAnalysis
};