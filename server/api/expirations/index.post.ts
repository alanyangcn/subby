import { db, schema } from 'hub:db'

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

  const now = Date.now()

  const insertResult = await db
    .insert(schema.expirations)
    .values({
      userId: user.id,
      title: title.trim(),
      expiryDate: Number(expiryDate),
      category: category || 'subscription',
      remindBeforeDays: remindBeforeDays !== undefined ? Number(remindBeforeDays) : 3,
      price: price !== undefined ? Number(price) : 0,
      currency: currency || 'CNY',
      renewalCycle: renewalCycle || 'once',
      autoRenew: autoRenew ? 1 : 0,
      notes: notes || '',
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  return insertResult[0]
})
