require("dotenv").config();

const fs = require("fs");
const path = require("path");

const {
    Client,
    Collection,
    GatewayIntentBits,
    Partials,
    Events,
    ActivityType
} = require("discord.js");

const {
    Player
} = require("discord-player");

const {
    DefaultExtractors
} = require("@discord-player/extractor");

const ffmpegPath = require("ffmpeg-static");


// ============================================================
// CRISPY TENDERS
// MAIN BOT ENTRY POINT
// ============================================================


// ============================================================
// ENVIRONMENT
// ============================================================

if (!process.env.DISCORD_TOKEN) {
    console.error("");
    console.error("======================================");
    console.error("❌ CRISPY TENDERS STARTUP ERROR");
    console.error("======================================");
    console.error("");
    console.error("DISCORD_TOKEN is missing from your .env file.");
    console.error("");
    process.exit(1);
}


// ============================================================
// FFMPEG
// ============================================================

if (ffmpegPath) {
    process.env.FFMPEG_PATH = ffmpegPath;

    console.log(
        `🎵 FFmpeg loaded: ${ffmpegPath}`
    );
} else {
    console.warn(
        "⚠️ ffmpeg-static was not found."
    );
}


// ============================================================
// CLIENT
// ============================================================

const client = new Client({
    intents: [

        // Discord servers
        GatewayIntentBits.Guilds,

        // Members
        GatewayIntentBits.GuildMembers,

        // Messages
        GatewayIntentBits.GuildMessages,

        // Required for message-content based features
        GatewayIntentBits.MessageContent,

        // REQUIRED FOR MUSIC
        GatewayIntentBits.GuildVoiceStates
    ],

    partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember
    ]
});


// ============================================================
// BOT DATA
// ============================================================

client.commands = new Collection();

client.startedAt = Date.now();


// ============================================================
// MUSIC PLAYER
// ============================================================

let musicPlayer = null;

try {

    musicPlayer = new Player(client);

    console.log(
        "🎵 Discord Player instance created."
    );

} catch (error) {

    console.error(
        "❌ Failed to create Discord Player:"
    );

    console.error(error);

}


// ============================================================
// RECURSIVE FILE FINDER
// ============================================================

function getJavaScriptFiles(directory) {

    let results = [];

    if (!fs.existsSync(directory)) {
        return results;
    }

    const entries = fs.readdirSync(
        directory,
        {
            withFileTypes: true
        }
    );

    for (const entry of entries) {

        const fullPath = path.join(
            directory,
            entry.name
        );


        if (entry.isDirectory()) {

            results.push(
                ...getJavaScriptFiles(
                    fullPath
                )
            );

        } else if (
            entry.isFile() &&
            entry.name.endsWith(".js")
        ) {

            results.push(
                fullPath
            );

        }
    }

    return results;
}


// ============================================================
// COMMAND LOADER
// ============================================================

const commandsPath = path.join(
    __dirname,
    "commands"
);

const commandFiles =
    getJavaScriptFiles(
        commandsPath
    );


console.log("");
console.log("======================================");
console.log("🍗 CRISPY TENDERS COMMAND LOADER");
console.log("======================================");
console.log("");


let loadedCommands = 0;
let skippedCommands = 0;


for (const file of commandFiles) {

    try {

        const command =
            require(file);


        // ----------------------------------------------------
        // Validate command
        // ----------------------------------------------------

        if (
            !command ||
            !command.data ||
            typeof command.execute !== "function"
        ) {

            console.warn(
                `⚠️ Skipping ${file} — missing command data or execute function.`
            );

            skippedCommands++;

            continue;
        }


        // ----------------------------------------------------
        // Get command name
        // ----------------------------------------------------

        const commandName =
            command.data.name;


        if (
            typeof commandName !== "string" ||
            !commandName.length
        ) {

            console.warn(
                `⚠️ Skipping ${file} — command has no valid name.`
            );

            skippedCommands++;

            continue;
        }


        // ----------------------------------------------------
        // Duplicate protection
        // ----------------------------------------------------

        if (
            client.commands.has(
                commandName
            )
        ) {

            console.warn(
                `⚠️ Duplicate command "/${commandName}" found in ${file}`
            );

            skippedCommands++;

            continue;
        }


        // ----------------------------------------------------
        // Store command
        // ----------------------------------------------------

        client.commands.set(
            commandName,
            command
        );


        console.log(
            `✅ Loaded /${commandName} ← ${path.relative(
                __dirname,
                file
            )}`
        );


        loadedCommands++;


    } catch (error) {

        console.error(
            `❌ Failed to load command ${file}`
        );

        console.error(error);

        skippedCommands++;
    }
}


console.log("");

console.log(
    `📦 Commands loaded: ${loadedCommands}`
);

console.log(
    `⚠️ Commands skipped: ${skippedCommands}`
);

console.log("");


// ============================================================
// EVENT LOADER
// ============================================================

const eventsPath = path.join(
    __dirname,
    "events"
);


if (fs.existsSync(eventsPath)) {

    const eventFiles =
        getJavaScriptFiles(
            eventsPath
        );


    for (const file of eventFiles) {

        try {

            const event =
                require(file);


            // ------------------------------------------------
            // Validate event
            // ------------------------------------------------

            if (
                !event ||
                !event.name ||
                typeof event.execute !== "function"
            ) {

                console.warn(
                    `⚠️ Skipping event ${file} — missing name or execute function.`
                );

                continue;
            }


            // ------------------------------------------------
            // Event wrapper
            // ------------------------------------------------

            const handler =
                async (...args) => {

                    try {

                        await event.execute(
                            ...args,
                            client
                        );

                    } catch (error) {

                        console.error(
                            `❌ Error in event "${event.name}":`
                        );

                        console.error(error);

                    }
                };


            // ------------------------------------------------
            // Register event
            // ------------------------------------------------

            if (event.once) {

                client.once(
                    event.name,
                    handler
                );

            } else {

                client.on(
                    event.name,
                    handler
                );

            }


            console.log(
                `✅ Loaded event: ${event.name}`
            );


        } catch (error) {

            console.error(
                `❌ Failed to load event ${file}:`
            );

            console.error(error);

        }
    }
}


// ============================================================
// MUSIC PLAYER INITIALIZATION
// ============================================================

async function initializeMusic() {

    if (!musicPlayer) {

        console.error(
            "❌ Music player was not created."
        );

        return false;
    }


    try {

        console.log("");
        console.log(
            "🎵 Initializing Crispy Tenders music system..."
        );


        // ----------------------------------------------------
        // Load Discord Player extractors
        // ----------------------------------------------------

        await musicPlayer.extractors.loadMulti(
            DefaultExtractors
        );


        console.log(
            "✅ Music extractors loaded."
        );


        // ----------------------------------------------------
        // Player debug messages
        // ----------------------------------------------------

        musicPlayer.on(
            "debug",
            message => {

                console.log(
                    `[MUSIC DEBUG] ${message}`
                );

            }
        );


        // ----------------------------------------------------
        // Player ready
        // ----------------------------------------------------

        console.log(
            "🎵 Crispy Tenders music system initialized."
        );

        return true;


    } catch (error) {

        console.error("");
        console.error(
            "======================================"
        );

        console.error(
            "❌ MUSIC INITIALIZATION FAILED"
        );

        console.error(
            "======================================"
        );

        console.error(error);

        console.error("");

        return false;
    }
}


// ============================================================
// READY
// ============================================================

client.once(
    Events.ClientReady,
    async readyClient => {

        console.log("");
        console.log("======================================");
        console.log("🍗 CRISPY TENDERS IS ONLINE");
        console.log("======================================");
        console.log("");

        console.log(
            `🤖 Logged in as: ${readyClient.user.tag}`
        );

        console.log(
            `🆔 Bot ID: ${readyClient.user.id}`
        );

        console.log(
            `🌐 Servers: ${readyClient.guilds.cache.size}`
        );

        console.log(
            `📦 Commands: ${client.commands.size}`
        );

        console.log("");


        // ----------------------------------------------------
        // Initialize music
        // ----------------------------------------------------

        const musicReady =
            await initializeMusic();


        // ----------------------------------------------------
        // Bot activity
        // ----------------------------------------------------

        readyClient.user.setActivity(
            "/help | Crispy Tenders",
            {
                type: ActivityType.Listening
            }
        );


        // ----------------------------------------------------
        // Final startup status
        // ----------------------------------------------------

        console.log(
            `🎵 Music: ${
                musicReady
                    ? "READY"
                    : "FAILED"
            }`
        );

        console.log("");

        console.log("======================================");
        console.log("🍗 CRISPY TENDERS READY");
        console.log("======================================");
        console.log("");

    }
);


// ============================================================
// INTERACTION HANDLER
// ============================================================

client.on(
    Events.InteractionCreate,
    async interaction => {


        // ----------------------------------------------------
        // Slash commands only
        // ----------------------------------------------------

        if (
            !interaction.isChatInputCommand()
        ) {
            return;
        }


        // ----------------------------------------------------
        // Find command
        // ----------------------------------------------------

        const command =
            client.commands.get(
                interaction.commandName
            );


        if (!command) {

            console.warn(
                `⚠️ Command /${interaction.commandName} was used but is not loaded.`
            );

            return;
        }


        // ----------------------------------------------------
        // Execute command
        // ----------------------------------------------------

        try {

            await command.execute(
                interaction,
                client
            );


        } catch (error) {

            console.error("");

            console.error(
                `❌ Error running /${interaction.commandName}:`
            );

            console.error(error);

            console.error("");


            const response = {
                content:
                    "❌ Something went wrong while running that command.",
                ephemeral: true
            };


            try {

                if (
                    interaction.replied ||
                    interaction.deferred
                ) {

                    await interaction.followUp(
                        response
                    );

                } else {

                    await interaction.reply(
                        response
                    );

                }

            } catch (
                replyError
            ) {

                console.error(
                    "❌ Could not send error response:"
                );

                console.error(
                    replyError
                );

            }
        }

    }
);


// ============================================================
// PROCESS ERROR HANDLING
// ============================================================

process.on(
    "unhandledRejection",
    error => {

        console.error("");

        console.error(
            "❌ Unhandled Promise Rejection:"
        );

        console.error(error);

        console.error("");

    }
);


process.on(
    "uncaughtException",
    error => {

        console.error("");

        console.error(
            "❌ Uncaught Exception:"
        );

        console.error(error);

        console.error("");

    }
);


// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================

async function shutdown(signal) {

    console.log("");
    console.log(
        `🛑 Received ${signal}. Shutting down Crispy Tenders...`
    );


    try {

        if (musicPlayer) {

            try {

                for (
                    const queue
                    of musicPlayer.nodes.cache.values()
                ) {

                    try {

                        queue.delete();

                    } catch {
                        // Ignore individual queue errors.
                    }

                }

            } catch (error) {

                console.error(
                    "⚠️ Error shutting down music queues:"
                );

                console.error(error);

            }
        }


        client.destroy();

        console.log(
            "✅ Crispy Tenders shut down cleanly."
        );

        process.exit(0);


    } catch (error) {

        console.error(
            "❌ Error during shutdown:"
        );

        console.error(error);

        process.exit(1);
    }
}


process.once(
    "SIGINT",
    () => shutdown("SIGINT")
);

process.once(
    "SIGTERM",
    () => shutdown("SIGTERM")
);


// ============================================================
// LOGIN
// ============================================================

console.log(
    "🔌 Connecting to Discord..."
);


client.login(
    process.env.DISCORD_TOKEN
);