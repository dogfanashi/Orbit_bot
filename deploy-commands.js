require("dotenv").config();

const fs = require("fs");
const path = require("path");

const {
    REST,
    Routes
} = require("discord.js");


// ============================================================
// ENVIRONMENT VARIABLES
// ============================================================

const TOKEN =
    process.env.DISCORD_TOKEN;

const CLIENT_ID =
    process.env.CLIENT_ID ||
    process.env.DISCORD_CLIENT_ID;

const GUILD_ID =
    process.env.GUILD_ID;


// ============================================================
// VALIDATION
// ============================================================

if (!TOKEN) {

    console.error(
        "❌ DISCORD_TOKEN is missing from .env"
    );

    process.exit(1);
}


if (!CLIENT_ID) {

    console.error(
        "❌ CLIENT_ID is missing from .env"
    );

    console.error(
        "Add your Discord Application ID as CLIENT_ID."
    );

    process.exit(1);
}


if (!/^\d+$/.test(CLIENT_ID)) {

    console.error(
        `❌ Invalid CLIENT_ID: "${CLIENT_ID}"`
    );

    console.error(
        "CLIENT_ID must contain only numbers."
    );

    process.exit(1);
}


if (
    GUILD_ID &&
    !/^\d+$/.test(GUILD_ID)
) {

    console.error(
        `❌ Invalid GUILD_ID: "${GUILD_ID}"`
    );

    console.error(
        "GUILD_ID must contain only numbers."
    );

    process.exit(1);
}


// ============================================================
// RECURSIVE FILE SEARCH
// ============================================================

function getCommandFiles(directory) {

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
                ...getCommandFiles(fullPath)
            );

        } else if (
            entry.isFile() &&
            entry.name.endsWith(".js")
        ) {

            results.push(fullPath);

        }

    }


    return results;
}


// ============================================================
// FIND COMMANDS
// ============================================================

const commandsPath = path.join(
    __dirname,
    "commands"
);


const commandFiles =
    getCommandFiles(commandsPath);


const commands = [];

const loadedNames = new Set();


console.log("");
console.log("======================================");
console.log("🚀 CRISPY TENDERS COMMAND DEPLOYMENT");
console.log("======================================");
console.log("");


// ============================================================
// LOAD COMMAND DATA
// ============================================================

for (const file of commandFiles) {

    try {

        const command = require(file);


        if (
            !command ||
            !command.data ||
            typeof command.data.toJSON !== "function"
        ) {

            console.warn(
                `⚠️ Skipping ${file} — missing valid command data.`
            );

            continue;
        }


        const json =
            command.data.toJSON();


        if (!json.name) {

            console.warn(
                `⚠️ Skipping ${file} — command has no name.`
            );

            continue;
        }


        if (loadedNames.has(json.name)) {

            console.warn(
                `⚠️ Duplicate command /${json.name} found.`
            );

            console.warn(
                `   File: ${file}`
            );

            continue;
        }


        loadedNames.add(
            json.name
        );


        commands.push(json);


        console.log(
            `✅ Found /${json.name} ← ${path.relative(__dirname, file)}`
        );

    } catch (error) {

        console.error(
            `❌ Failed to load ${file}`
        );

        console.error(error);

    }
}


// ============================================================
// SUMMARY
// ============================================================

console.log("");

console.log(
    `📦 Commands found: ${commands.length}`
);


if (commands.length === 0) {

    console.error("");
    console.error(
        "❌ No valid commands were found."
    );

    console.error(
        "Make sure every command exports:"
    );

    console.error(
        "data: SlashCommandBuilder"
    );

    console.error(
        "execute: async (interaction) => {}"
    );

    process.exit(1);
}


console.log("");


// ============================================================
// DISCORD REST
// ============================================================

const rest = new REST({
    version: "10"
}).setToken(TOKEN);


// ============================================================
// DEPLOY
// ============================================================

async function deployCommands() {

    try {

        let route;


        // ----------------------------------------------------
        // GUILD DEPLOYMENT
        // ----------------------------------------------------

        if (GUILD_ID) {

            route =
                Routes.applicationGuildCommands(
                    CLIENT_ID,
                    GUILD_ID
                );


            console.log(
                `🏠 Deploying to guild: ${GUILD_ID}`
            );

        }


        // ----------------------------------------------------
        // GLOBAL DEPLOYMENT
        // ----------------------------------------------------

        else {

            route =
                Routes.applicationCommands(
                    CLIENT_ID
                );


            console.log(
                "🌎 Deploying globally..."
            );

        }


        await rest.put(
            route,
            {
                body: commands
            }
        );


        console.log("");
        console.log(
            `✅ Successfully deployed ${commands.length} commands!`
        );


        if (GUILD_ID) {

            console.log(
                "⚡ Guild commands should appear almost immediately."
            );

        } else {

            console.log(
                "🌎 Global commands may take some time to appear."
            );

        }


        console.log("");
        console.log("======================================");
        console.log("✅ DEPLOYMENT COMPLETE");
        console.log("======================================");


    } catch (error) {

        console.error("");
        console.error(
            "❌ Failed to deploy commands:"
        );

        console.error(error);

        process.exit(1);

    }

}


deployCommands();