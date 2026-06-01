import { db, schema } from 'hub:db'
import { eq } from 'drizzle-orm'

export default eventHandler(async (event) => {
  const sessionToken = getCookie(event, 'session_token')
  if (sessionToken) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionToken))
    deleteCookie(event, 'session_token')
  }

  return { success: true }
})
