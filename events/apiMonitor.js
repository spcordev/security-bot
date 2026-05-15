const {
    EmbedBuilder
} = require('discord.js');

const {
    getStats
} = require('../services/apiMonitor');

module.exports = async (client) => {

    const channelId =
        process.env.API_MONITOR_CHANNEL_ID;

    if (!channelId) {

        console.log(
            'API_MONITOR_CHANNEL_ID missing.'
        );

        return;
    }

    const channel =
        client.channels.cache.get(channelId);

    if (!channel) {

        console.log(
            'API monitor channel not found.'
        );

        return;
    }

    // ======================================
    // UPDATE LOOP
    // ======================================

    setInterval(async () => {

        try {

            const stats =
                getStats();

            const embed =
                new EmbedBuilder()

                    .setColor('#2B2D31')

                    .setTitle(
                        'API Monitor'
                    )

                    .setDescription(

                        `**Requests:** ${stats.totalRequests}\n` +

                        `**URL Scans:** ${stats.urlScans}\n` +

                        `**File Scans:** ${stats.fileScans}\n\n` +

                        `**Status:** Operational`
                    )

                    .setFooter({

                        text:
                            `Updated: ${new Date().toLocaleTimeString()}`
                    });

            // pegar última msg
            const messages =
                await channel.messages.fetch({
                    limit: 1
                });

            const lastMessage =
                messages.first();

            // editar
            if (
                lastMessage &&
                lastMessage.author.id ===
                client.user.id
            ) {

                await lastMessage.edit({

                    embeds: [embed]
                });

            } else {

                await channel.send({

                    embeds: [embed]
                });
            }

        } catch (error) {

            console.log(
                '\n===== API MONITOR ERROR =====\n'
            );

            console.log(error);
        }

    }, 10000);
};