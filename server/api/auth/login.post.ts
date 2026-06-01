import { db, schema } from 'hub:db'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

export default eventHandler(async (event) => {
  const body = await readBody(event)
  const { username, password } = body || {}

  if (!username || !password) {
    throw createError({
      statusCode: 400,
      statusMessage: '请提供用户名和密码',
    })
  }

  const trimmedUsername = username.trim()

  // Find user
  const userResult = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.username, trimmedUsername))
    .limit(1)

  if (userResult.length === 0) {
    throw createError({
      statusCode: 401,
      statusMessage: '用户名或密码不正确',
    })
  }

  const user = userResult[0]
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: '用户名或密码不正确',
    })
  }

  // Verify password
  const isValid = verifyPassword(password, user.passwordHash)
  if (!isValid) {
    throw createError({
      statusCode: 401,
      statusMessage: '用户名或密码不正确',
    })
  }

  // Create session
  const sessionToken = randomUUID()
  const now = Date.now()
  const expiresAt = now + 7 * 24 * 60 * 60 * 1000 // 7 days

  await db.insert(schema.sessions).values({
    id: sessionToken,
    userId: user.id,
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
      id: user.id,
      username: user.username,
      createdAt: user.createdAt,
    },
  }
})
