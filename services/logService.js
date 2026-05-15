const {
    EmbedBuilder
} = require('discord.js');

async function quarantineThreat({

    client,
    user,
    content,
    detections,
    channelName

}) {

    try {

        const logChannel =
            await client.channels.fetch(
                process.env.LOG_CHANNEL_ID
            );

        if (!logChannel) return;

        const embed = new EmbedBuilder()

            .setColor('#2B0D0D')

            .setTitle('Threat Quarantined')

            .addFields(

                {
                    name: 'User',
                    value: `${user.tag}`,
                    inline: true
                },

                {
                    name: 'Channel',
                    value: `#${channelName}`,
                    inline: true
                },

                {
                    name: 'Detections',
                    value: `${detections}`,
                    inline: true
                }
            )

            .addFields({

                name: 'Original Content',

                value:
                    content.length > 1000
                        ? content.slice(0, 1000)
                        : content
            })

            .setFooter({

                text:
                    'Security Quarantine System'
            })

            .setTimestamp();

        await logChannel.send({

            embeds: [embed]
        });

    } catch (error) {

        console.log(error);
    }
}

module.exports = quarantineThreat;