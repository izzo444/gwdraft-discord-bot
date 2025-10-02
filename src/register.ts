
import 'dotenv/config'
import { REST } from '@discordjs/rest'
import { Routes } from 'discord-api-types/v9'
import { commands } from './commands'

async function main() {
  const token = process.env.DISCORD_TOKEN as string
  const clientId = process.env.CLIENT_ID as string
  const guildId = process.env.GUILD_ID as string
  if (!token || !clientId || !guildId) {
    console.error('Faltan variables: DISCORD_TOKEN / CLIENT_ID / GUILD_ID')
    process.exit(1)
  }
  const rest = new REST({ version: '9' }).setToken(token)
  await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands })
  console.log('✅ Comandos registrados en el guild', guildId)
}
main().catch(console.error)
