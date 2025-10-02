import { Client, CommandInteraction, Guild } from 'discord.js'
import { drafts } from '../../firebase'
import { GuildId } from '../../types'
import { deserializeDraft, Draft, DraftDoc } from './draft'

const draftRegistry: { [k: GuildId]: { [id: string]: Draft } } = {}

export function addDraft(draft: Draft) {
  if (!draftRegistry[draft.guildId]) draftRegistry[draft.guildId] = {}
  draftRegistry[draft.guildId][draft.id] = draft
}

export function getDraftById(guildId: GuildId | undefined, id: string | undefined) {
  if (!guildId) return
  const map = draftRegistry[guildId]
  if (!map) return
  if (id) return map[id]
  // if only one draft, return it
  const keys = Object.keys(map)
  if (keys.length === 1) return map[keys[0]]
  return undefined
}

}

export function removeDraft(draft: Draft) {
  delete draftRegistry[draft.guildId]
}

export async function getMessage(guild: Guild, channelId: string, messageId: string) {
  try {
    const channel = guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId))

    if (channel?.isText()) {
      let msg = channel.messages.cache.get(messageId)

      if (!msg) {
        msg = await channel.messages.fetch(messageId, { force: true })
      }

      return msg
    }
  } catch (e) {
    console.warn(`Could not get or fetch embed message from ${guild.name}`)
    console.error(e)
  }
}

export async function loadExistingDrafts(client: Client) {
  console.log('Checking for existing drafts...')

  for (let [key, guild] of client.guilds.cache) {
    try {
      const query = await drafts
        .where('guildId', '==', guild.id)
        .where('canceledAt', '==', null)
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get()

      const doc = query.docs[0]

      if (doc) {
        const data = doc.data() as DraftDoc

        if (data.canceledAt) {
          console.log(`The draft in ${guild.name} has been canceled`)
        } else {
          const msg = await getMessage(guild, data.channelId, data.messages.embed)

          if (msg) {
            const draft = await deserializeDraft(guild, doc.id, data)

            await draft.initializeExistingDraft()

            addDraft(draft)
          } else {
            console.log(`Could not find embed message for draft in ${guild.name}`)
          }
        }
      }
    } catch (e) {
      console.warn(`Could not fetch draft document for guild ${guild.name}`)
      console.log(e)
    }
  }

  console.log('Existing drafts have been loaded')
}


export function listDrafts(guildId: GuildId | undefined): Draft[] {
  if (!guildId) return []
  const map = draftRegistry[guildId] || {}
  return Object.values(map)
}

export function removeDraftById(guildId: GuildId | undefined, id: string) {
  if (!guildId) return
  if (draftRegistry[guildId]) {
    delete draftRegistry[guildId][id]
  }
}
