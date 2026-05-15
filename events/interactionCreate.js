const quarantineThreat = require(
    '../services/logService'
);

module.exports = async (interaction) => {

    try {

        if (!interaction.isButton()) return;

        // RESPONDE IMEDIATAMENTE
        await interaction.deferUpdate();

        // mensagem original
        const originalMessage =
            interaction.message.reference

                ? await interaction.channel.messages.fetch(
                    interaction.message.reference.messageId
                ).catch(() => null)

                : null;

        // =========================
        // REMOVER
        // =========================

        if (interaction.customId === 'remove') {

            const embed =
                interaction.message.embeds[0];

            let detections = 'Unknown';

            // pegar número de detecções
            if (embed?.description) {

                const match =
                    embed.description.match(/\d+/);

                if (match) {
                    detections = match[0];
                }
            }

            // enviar para quarantine
            await quarantineThreat({

                client: interaction.client,

                user: interaction.user,

                content:
                    originalMessage?.content ||
                    'Unknown',

                detections,

                channelName:
                    interaction.channel.name
            });

            // apagar mensagem original
            if (originalMessage) {

                await originalMessage.delete()
                    .catch(() => {});
            }

            // apagar embed
            await interaction.message.delete()
                .catch(() => {});
        }

        // =========================
        // MANTER
        // =========================

        if (
            interaction.customId.startsWith(
                'allow_'
            )
        ) {

            const malicious =
                interaction.customId.split('_')[1];

            await interaction.editReply({

                embeds: [],

                content:
                    `${malicious} detections identified`,

                components: []
            });
        }

    } catch (error) {

        console.log(error);
    }
};