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

  const body = await readBody(event)
  const { oldPassword, newPassword, confirmPassword } = body || {}

  if (!oldPassword || !newPassword || !confirmPassword) {
    throw createError({
      statusCode: 400,
      statusMessage: '请提供旧密码、新密码和确认新密码',
    })
  }

  if (newPassword !== confirmPassword) {
    throw createError({
      statusCode: 400,
      statusMessage: '两次输入的新密码不一致',
    })
  }

  if (newPassword.length < 6) {
    throw createError({
      statusCode: 400,
      statusMessage: '新密码长度不能少于 6 位',
    })
  }

  // Fetch full user including password hash
  const fullUserResult = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, user.id))
    .limit(1)

  if (fullUserResult.length === 0) {
    throw createError({
      statusCode: 404,
      statusMessage: '用户不存在',
    })
  }

  const fullUser = fullUserResult[0]
  if (!fullUser) {
    throw createError({
      statusCode: 404,
      statusMessage: '用户不存在',
    })
  }

  // Verify old password
  const isOldValid = verifyPassword(oldPassword, fullUser.passwordHash)
  if (!isOldValid) {
    throw createError({
      statusCode: 400,
      statusMessage: '旧密码输入错误',
    })
  }

  // Hash new password
  const newHash = hashPassword(newPassword)

  // Update
  await db
    .update(schema.users)
    .set({ passwordHash: newHash })
    .where(eq(schema.users.id, user.id))

  // Invalidate other sessions if desired, but here we'll just keep the current session.
  return { success: true }
})
