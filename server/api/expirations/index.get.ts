import { db, schema } from 'hub:db'
import { eq, and, like, asc, desc } from 'drizzle-orm'

export default eventHandler(async (event) => {
  const user = event.context.user
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: '未授权，请先登录',
    })
  }

  const query = getQuery(event)
  const { q, category, sort } = query || {}

  const conditions = [eq(schema.expirations.userId, user.id)]

  if (category && category !== 'all') {
    conditions.push(eq(schema.expirations.category, String(category)))
  }

  if (q) {
    conditions.push(like(schema.expirations.title, `%${String(q)}%`))
  }

  let order = asc(schema.expirations.expiryDate)
  if (sort === 'expiry_desc') {
    order = desc(schema.expirations.expiryDate)
  }
  else if (sort === 'price_asc') {
    order = asc(schema.expirations.price)
  }
  else if (sort === 'price_desc') {
    order = desc(schema.expirations.price)
  }
  else if (sort === 'title_asc') {
    order = asc(schema.expirations.title)
  }
  else if (sort === 'title_desc') {
    order = desc(schema.expirations.title)
  }

  const items = await db
    .select()
    .from(schema.expirations)
    .where(and(...conditions))
    .orderBy(order)

  return items
})
