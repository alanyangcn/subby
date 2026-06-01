import { db, schema } from 'hub:db'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  // Avoid checking auth on public assets or Nuxt internals
  if (event.path.startsWith('/_nuxt') || event.path.startsWith('/api/_')) {
    return
  }

  const sessionToken = getCookie(event, 'session_token')
  if (!sessionToken) {
    event.context.session = null
    event.context.user = null
    return
  }

  try {
    const sessionResult = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.id, sessionToken))
      .limit(1)

    if (sessionResult.length === 0) {
      deleteCookie(event, 'session_token')
      event.context.session = null
      event.context.user = null
      return
    }

    const session = sessionResult[0]
    const now = Date.now()

    if (session.expiresAt < now) {
      await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionToken))
      deleteCookie(event, 'session_token')
      event.context.session = null
      event.context.user = null
      return
    }

    const userResult = await db
      .select({
        id: schema.users.id,
        username: schema.users.username,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.id, session.userId))
      .limit(1)

    if (userResult.length === 0) {
      await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionToken))
      deleteCookie(event, 'session_token')
      event.context.session = null
      event.context.user = null
      return
    }

    // Extend session expiration if it's expiring within the next 3 days
    if (session.expiresAt - now < 3 * 24 * 60 * 60 * 1000) {
      const newExpiresAt = now + 7 * 24 * 60 * 60 * 1000
      await db
        .update(schema.sessions)
        .set({ expiresAt: newExpiresAt })
        .where(eq(schema.sessions.id, sessionToken))

      setCookie(event, 'session_token', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        expires: new Date(newExpiresAt),
      })
      session.expiresAt = newExpiresAt
    }

    event.context.session = session
    event.context.user = userResult[0]
  }
  catch (error) {
    console.error('Auth middleware error:', error)
    event.context.session = null
    event.context.user = null
  }
})
