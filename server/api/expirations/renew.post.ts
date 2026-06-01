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
  const existingResult = await db
    .select()
    .from(schema.expirations)
    .where(and(eq(schema.expirations.id, Number(id)), eq(schema.expirations.userId, user.id)))
    .limit(1)

  if (existingResult.length === 0) {
    throw createError({
      statusCode: 404,
      statusMessage: '未找到该项目或无权操作',
    })
  }

  const item = existingResult[0]
  if (!item) {
    throw createError({
      statusCode: 404,
      statusMessage: '未找到该项目或无权操作',
    })
  }

  // Calculate new expiration date
  // If the current expiry date is in the past, renew from TODAY to make it active,
  // otherwise renew from the CURRENT EXPIRY date to stack.
  const baseTime = item.expiryDate < Date.now() ? Date.now() : item.expiryDate
  const date = new Date(baseTime)

  if (item.renewalCycle === 'monthly') {
    date.setMonth(date.getMonth() + 1)
  }
  else if (item.renewalCycle === 'yearly') {
    date.setFullYear(date.getFullYear() + 1)
  }
  else {
    // default to adding 30 days if once
    date.setDate(date.getDate() + 30)
  }

  const newExpiryDate = date.getTime()
  const now = Date.now()

  const updateResult = await db
    .update(schema.expirations)
    .set({
      expiryDate: newExpiryDate,
      updatedAt: now,
    })
    .where(eq(schema.expirations.id, item.id))
    .returning()

  return updateResult[0]
})
