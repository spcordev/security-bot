const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    AttachmentBuilder
} = require('discord.js');

const fs = require('fs');

const path = require('path');

const fetch = require('node-fetch');

const { v4: uuidv4 } = require('uuid');

const isLink = require('../utils/isLink');

const branding =
    require('../config/branding');

const {
    scanUrl,
    getFinalAnalysis
} = require('../services/virusTotalService');

const {
    uploadFile,
    waitForCompletion,
    getFinalFileAnalysis
} = require('../services/fileScanService');

const {
    calculateRisk
} = require('../security/riskEngine');

const {
    addRequest,
    addUrlScan,
    addFileScan
} = require('../services/apiMonitor');

// =====================================
// DARK CYBERSEC COLORS
// =====================================

const colors = {

    SAFE: '#16211B',

    LOW: '#2C2F36',

    MEDIUM: '#473626',

    HIGH: '#4A1F1F',

    CRITICAL: '#240B0B'
};

module.exports = async (message) => {

    try {

        if (message.author.bot) return;

        // =====================================
        // URL SCAN
        // =====================================

        if (
            message.content &&
            isLink(message.content)
        ) {

            addRequest();

            addUrlScan();

            await handleUrlScan(message);
        }

        // =====================================
        // FILE SCAN
        // =====================================

        if (message.attachments.size > 0) {

            addRequest();

            addFileScan();

            await handleFileScan(message);
        }

    } catch (error) {

        console.log(
            '\n===== MESSAGE CREATE ERROR =====\n'
        );

        console.log(error);
    }
};

// =====================================
// URL SCAN
// =====================================

async function handleUrlScan(message) {

    const progressMessage =
        await createProgressMessage(message);

    const progressController =
        startProgressAnimation(
            progressMessage
        );

    const analysisId =
        await scanUrl(message.content);

    if (!analysisId) {

        clearInterval(
            progressController.interval
        );

        return progressMessage.edit({

            content:
                '```' +
                '\nScan failed.' +
                '\n```'
        });
    }

    const analysis =
        await getFinalAnalysis(analysisId);

    clearInterval(
        progressController.interval
    );

    if (!analysis) {

        return progressMessage.edit({

            content:
                '```' +
                '\nAnalysis failed.' +
                '\n```'
        });
    }

    const malicious =
        analysis.data.attributes.stats
            .malicious || 0;

    await finishAnalysis({

        message,

        progressMessage,

        malicious
    });
}

// =====================================
// FILE SCAN
// =====================================

async function handleFileScan(message) {

    try {

        const attachment =
            message.attachments.first();

        if (!attachment) return;

        const progressMessage =
            await createProgressMessage(message);

        const progressController =
            startProgressAnimation(
                progressMessage
            );

        // =====================================
        // TEMP FILE
        // =====================================

        const tempPath = path.join(

            __dirname,

            '..',

            'temp',

            `${uuidv4()}_${attachment.name}`
        );

        // =====================================
        // DOWNLOAD FILE
        // =====================================

        const response =
            await fetch(attachment.url);

        if (!response.ok) {

            clearInterval(
                progressController.interval
            );

            return progressMessage.edit({

                content:
                    '```' +
                    '\nDownload failed.' +
                    '\n```'
            });
        }

        const buffer =
            await response.buffer();

        fs.writeFileSync(
            tempPath,
            buffer
        );

        // =====================================
        // UPLOAD FILE
        // =====================================

        const uploadResult =
            await uploadFile(tempPath);

        if (!uploadResult) {

            clearInterval(
                progressController.interval
            );

            fs.unlinkSync(tempPath);

            return progressMessage.edit({

                content:
                    '```' +
                    '\nUpload failed.' +
                    '\n```'
            });
        }

        const {
            analysisId,
            sha256
        } = uploadResult;

        // =====================================
        // WAIT ANALYSIS
        // =====================================

        const completed =
            await waitForCompletion(
                analysisId
            );

        clearInterval(
            progressController.interval
        );

        if (!completed) {

            fs.unlinkSync(tempPath);

            return progressMessage.edit({

                content:
                    '```' +
                    '\nAnalysis timeout.' +
                    '\n```'
            });
        }

        // =====================================
        // FINAL REPORT
        // =====================================

        const analysis =
            await getFinalFileAnalysis(
                sha256
            );

        fs.unlinkSync(tempPath);

        if (!analysis) {

            return progressMessage.edit({

                content:
                    '```' +
                    '\nAnalysis failed.' +
                    '\n```'
            });
        }

        const malicious =
            analysis.data.attributes
                .last_analysis_stats
                .malicious || 0;

        await finishAnalysis({

            message,

            progressMessage,

            malicious
        });

    } catch (error) {

        console.log(
            '\n===== FILE SCAN ERROR =====\n'
        );

        console.log(error);
    }
}

// =====================================
// FINAL RESULT
// =====================================

async function finishAnalysis({

    message,
    progressMessage,
    malicious

}) {

    // =====================================
    // COMPLETE BAR
    // =====================================

    await progressMessage.edit({

        content:
            '```' +
            '\nThreat Analysis ...' +
            '\n' +
            '\n▰▰▰▰▰▰▰▰▰▰ 100%' +
            '\n```'
    });

    // =====================================
    // MICRO DELAY
    // =====================================

    await new Promise(resolve =>
        setTimeout(resolve, 350)
    );

    // =====================================
    // SAFE RESULT
    // =====================================

    if (malicious === 0) {

        await progressMessage.delete()
            .catch(() => {});

        const safeEmbed =
            new EmbedBuilder()

                .setColor(
                    colors.SAFE
                )

                .setAuthor({

                    name:
                        branding.NAME,

                    iconURL:
                        branding.ICON
                })

                .setDescription(

                    '```' +

                    '\nTHREAT STATUS' +

                    '\nSAFE' +

                    '\n' +

                    '\nDETECTIONS' +

                    '\n0' +

                    '\n' +

                    '\nENGINE' +

                    '\nVirusTotal' +

                    '\n```'
                )

                .setFooter({

                    text:
                        branding.FOOTER
                });

        return message.reply({

            embeds: [safeEmbed],

            files: [

                new AttachmentBuilder(
                    './assets/logo.png'
                )
            ]
        });
    }

    // =====================================
    // RISK ENGINE
    // =====================================

    const risk =
        calculateRisk(malicious);

    // =====================================
    // THREAT EMBED
    // =====================================

    const embed =
        new EmbedBuilder()

            .setColor(

                colors[risk.level] ||
                colors.LOW
            )

            .setAuthor({

                name:
                    branding.NAME,

                iconURL:
                    branding.ICON
            })

            .setDescription(

                '```' +

                '\nTHREAT STATUS' +

                '\nMALICIOUS' +

                '\n' +

                '\nDETECTIONS' +

                `\n${malicious}` +

                '\n' +

                '\nRISK SCORE' +

                `\n${risk.level}` +

                '\n' +

                '\nENGINE' +

                '\nVirusTotal' +

                '\n```'
            )

            .setFooter({

                text:
                    branding.FOOTER
            });

    // =====================================
    // BUTTONS
    // =====================================

    const buttons =
        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        `allow_${malicious}`
                    )

                    .setLabel('Manter')

                    .setStyle(
                        ButtonStyle.Secondary
                    ),

                new ButtonBuilder()

                    .setCustomId('remove')

                    .setLabel('Remover')

                    .setStyle(
                        ButtonStyle.Danger
                    )
            );

    // =====================================
    // REMOVE PROGRESS
    // =====================================

    await progressMessage.delete()
        .catch(() => {});

    // =====================================
    // SEND RESULT
    // =====================================

    await message.reply({

        embeds: [embed],

        components: [buttons],

        files: [

            new AttachmentBuilder(
                './assets/logo.png'
            )
        ]
    });
}

// =====================================
// CREATE PROGRESS MESSAGE
// =====================================

async function createProgressMessage(
    message
) {

    return await message.reply({

        content:
            '```' +
            '\nThreat Analysis .' +
            '\n' +
            '\n▱▱▱▱▱▱▱▱▱▱ 0%' +
            '\n```'
    });
}

// =====================================
// PROGRESS ANIMATION
// =====================================

function startProgressAnimation(
    progressMessage
) {

    const frames = [

        {
            bar:
                '▰▱▱▱▱▱▱▱▱▱',

            percent: '5%',

            dots: '.'
        },

        {
            bar:
                '▰▱▱▱▱▱▱▱▱▱',

            percent: '12%',

            dots: '..'
        },

        {
            bar:
                '▰▰▱▱▱▱▱▱▱▱',

            percent: '18%',

            dots: '...'
        },

        {
            bar:
                '▰▰▰▱▱▱▱▱▱▱',

            percent: '27%',

            dots: '.'
        },

        {
            bar:
                '▰▰▰▱▱▱▱▱▱▱',

            percent: '36%',

            dots: '..'
        },

        {
            bar:
                '▰▰▰▰▱▱▱▱▱▱',

            percent: '48%',

            dots: '...'
        },

        {
            bar:
                '▰▰▰▰▰▱▱▱▱▱',

            percent: '61%',

            dots: '.'
        },

        {
            bar:
                '▰▰▰▰▰▰▱▱▱▱',

            percent: '73%',

            dots: '..'
        },

        {
            bar:
                '▰▰▰▰▰▰▰▱▱▱',

            percent: '84%',

            dots: '...'
        },

        {
            bar:
                '▰▰▰▰▰▰▰▰▱▱',

            percent: '93%',

            dots: '.'
        }
    ];

    let index = 0;

    const interval =
        setInterval(async () => {

            try {

                if (index >= frames.length) {

                    return;
                }

                const frame =
                    frames[index];

                await progressMessage.edit({

                    content:
                        '```' +

                        `\nThreat Analysis ${frame.dots}` +

                        '\n' +

                        `\n${frame.bar} ${frame.percent}` +

                        '\n```'
                });

                index++;

            } catch {

            }

        }, 650);

    return {
        interval
    };
}