import { db, schema } from 'hub:db'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

export default eventHandler(async (event) => {
  const body = await readBody(event)
  const { username, password, confirmPassword } = body || {}

  if (!username || !password || !confirmPassword) {
    throw createError({
      statusCode: 400,
      statusMessage: '请提供用户名、密码和确认密码',
    })
  }

  if (password !== confirmPassword) {
    throw createError({
      statusCode: 400,
      statusMessage: '两次输入的密码不一致',
    })
  }

  if (password.length < 6) {
    throw createError({
      statusCode: 400,
      statusMessage: '密码长度不能少于 6 位',
    })
  }

  const trimmedUsername = username.trim()
  if (trimmedUsername.length < 3) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户名长度不能少于 3 位',
    })
  }

  // Check if user already exists
  const existingUser = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.username, trimmedUsername))
    .limit(1)

  if (existingUser.length > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: '用户名已被注册',
    })
  }

  // Hash password
  const passwordHash = hashPassword(password)

  // Insert user
  const now = Date.now()
  const insertResult = await db
    .insert(schema.users)
    .values({
      username: trimmedUsername,
      passwordHash,
      createdAt: now,
    })
    .returning({
      id: schema.users.id,
      username: schema.users.username,
      createdAt: schema.users.createdAt,
    })

  const newUser = insertResult[0]
  if (!newUser) {
    throw createError({
      statusCode: 500,
      statusMessage: '注册失败，请稍后重试',
    })
  }

  // Create session
  const sessionToken = randomUUID()
  const expiresAt = now + 7 * 24 * 60 * 60 * 1000 // 7 days

  await db.insert(schema.sessions).values({
    id: sessionToken,
    userId: newUser.id,
    expiresAt,
    createdAt: now,
  })

  // Set cookie
  setCookie(event, 'session_token', sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: new Date(expiresAt),
    path: '/',
  })

  return {
    user: {
      id: newUser.id,
      username: newUser.username,
      createdAt: newUser.createdAt,
    },
  }
})
