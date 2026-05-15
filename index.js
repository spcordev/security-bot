require('dotenv').config();

const {

    Client,
    GatewayIntentBits,
    Partials,
    ActivityType

} = require('discord.js');

const fs = require('fs');

const path = require('path');

// =====================================
// CLIENT
// =====================================

const client = new Client({

    intents: [

        GatewayIntentBits.Guilds,

        GatewayIntentBits.GuildMessages,

        GatewayIntentBits.MessageContent

    ],

    partials: [

        Partials.Channel
    ]
});

// =====================================
// READY EVENT
// =====================================

client.once(

    'clientReady',

    async () => {

        console.log(

            `Bot online: ${client.user.tag}`
        );

        // =====================================
        // STATUS ROTATION
        // =====================================

        const statuses = [

            'Monitoring Threats',

            'Scanning URLs',

            'Protecting Server',

            'Analyzing Files',

            'SOC Pipeline Active',

            'Threat Intelligence',

            'Enterprise Security',

            'Real-Time Analysis'
        ];

        let index = 0;

        // =====================================
        // INITIAL STATUS
        // =====================================

        client.user.setPresence({

            activities: [

                {

                    name:
                        statuses[0],

                    type:
                        ActivityType.Watching
                }
            ],

            status: 'online'
        });

        // =====================================
        // ROTATING STATUS
        // =====================================

        setInterval(() => {

            index++;

            if (
                index >= statuses.length
            ) {

                index = 0;
            }

            client.user.setPresence({

                activities: [

                    {

                        name:
                            statuses[index],

                        type:
                            ActivityType.Watching
                    }
                ],

                status: 'online'
            });

        }, 10000);
    }
);

// =====================================
// EVENTS LOADER
// =====================================

const eventsPath = path.join(

    __dirname,

    'events'
);

const eventFiles =

    fs.readdirSync(eventsPath)

        .filter(file =>
            file.endsWith('.js')
        );

for (const file of eventFiles) {

    const event =
        require(

            path.join(
                eventsPath,
                file
            )
        );

    const eventName =
        file.split('.js')[0];

    client.on(

        eventName,

        (...args) =>
            event(...args)
    );
}

// =====================================
// LOGIN
// =====================================

client.login(

    process.env.DISCORD_TOKEN
);