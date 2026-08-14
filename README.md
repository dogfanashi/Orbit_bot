# Crispy Tenders

## Setup

1. Install Node.js 20 or newer.
2. Extract this ZIP.
3. Open the folder in Command Prompt/PowerShell.
4. Run `npm install`.
5. Copy `.env.example` to `.env`.
6. Put your bot token into `DISCORD_TOKEN`.
7. Keep `CLIENT_ID=1537441652208177244`.
8. Put your test server ID into `GUILD_ID`.
9. Run `npm run deploy`.
10. Run `npm start`.

## Commands

This build uses grouped slash commands:

- `/economy balance`, `/economy daily`, `/economy work`, `/economy pay`, `/economy rob`, `/economy profile`, `/economy leaderboard`
- `/leveling level`, `/leveling leaderboard`
- `/games rps`, `/games flipcoin`, `/games roll`
- `/utility info`, `/utility uptime`, `/utility avatar`, `/utility membercount`, `/utility serverinfo`, `/utility whois`, `/utility randomcolor`, `/utility color`
- `/fun dadjoke`, `/fun cat`, `/fun dog`, `/fun pug`, `/fun norris`, `/fun pokemon`
- `/moderation ban`, `/moderation kick`, `/moderation mute`, `/moderation unmute`, `/moderation purge`, `/moderation warn`
- `/music play`, `/music pause`, `/music resume`, `/music skip`, `/music stop`, `/music queue`, `/music nowplaying`
- `/battle`
- `/deck`
- `/server announce`
- `/server settings`
- `/ticket create`
- `/giveaway create`
- `/help`

## Automatic leveling

Users receive 5–10 XP at most once per minute when they send a message. XP requirements increase with level.

## Important

The music commands are an interface shell. They do not stream audio until a voice/music provider is added.

Never upload `.env` or your bot token.
