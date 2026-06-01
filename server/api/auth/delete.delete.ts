import { db, schema } from 'hub:db'
import { eq } from 'drizzle-orm'

export default eventHandler(async (event) => {
  const user = event.context.user
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: '未授权，请先登录',
    })
  }

  // Delete user from DB. Foreign keys have onDelete: 'cascade', so this will clear sessions and expirations.
  await db.delete(schema.users).where(eq(schema.users.id, user.id))

  // Clear cookie
  deleteCookie(event, 'session_token')

  return { success: true }
})
