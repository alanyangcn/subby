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
  const {
    id,
    title,
    expiryDate,
    category,
    remindBeforeDays,
    price,
    currency,
    renewalCycle,
    autoRenew,
    notes,
  } = body || {}

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: '缺少项目ID',
    })
  }

  if (!title || !title.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: '标题不能为空',
    })
  }

  if (!expiryDate) {
    throw createError({
      statusCode: 400,
      statusMessage: '到期日期不能为空',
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

  const now = Date.now()

  const updateResult = await db
    .update(schema.expirations)
    .set({
      title: title.trim(),
      expiryDate: Number(expiryDate),
      category: category || 'subscription',
      remindBeforeDays: remindBeforeDays !== undefined ? Number(remindBeforeDays) : 3,
      price: price !== undefined ? Number(price) : 0,
      currency: currency || 'CNY',
      renewalCycle: renewalCycle || 'once',
      autoRenew: autoRenew ? 1 : 0,
      notes: notes || '',
      updatedAt: now,
    })
    .where(eq(schema.expirations.id, Number(id)))
    .returning()

  return updateResult[0]
})
