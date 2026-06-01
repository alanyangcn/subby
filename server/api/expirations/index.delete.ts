import { db, schema } from 'hub:db'
import { eq, and } from 'drizzle-orm'

export default eventHandler(async (event) => {
  const user = event.context.user
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: '未授权，请先登录',
    })
  }

  const body = await readBody(event)
  const { id } = body || {}

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: '缺少项目ID',
    })
  }

  // Find and verify ownership
  const existing = await db
    .select()
    .from(schema.expirations)
    .where(and(eq(schema.expirations.id, Number(id)), eq(schema.expirations.userId, user.id)))
    .limit(1)

  if (existing.length === 0) {
    throw createError({
      statusCode: 404,
      statusMessage: '未找到该项目或无权操作',
    })
  }

  await db.delete(schema.expirations).where(eq(schema.expirations.id, Number(id)))

  return { success: true }
})
