import { integer, sqliteTable, text, real } from 'drizzle-orm/sqlite-core'

export const messages = sqliteTable('messages', {
  id: integer().primaryKey({ autoIncrement: true }),
  text: text().notNull(),
  createdAt: integer('created_at').notNull(),
})

export const users = sqliteTable('users', {
  id: integer().primaryKey({ autoIncrement: true }),
  username: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const sessions = sqliteTable('sessions', {
  id: text().primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const expirations = sqliteTable('expirations', {
  id: integer().primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text().notNull(),
  expiryDate: integer('expiry_date').notNull(), // timestamp in ms
  category: text().notNull(), // 'subscription', 'domain', 'hosting', 'other'
  remindBeforeDays: integer('remind_before_days').notNull().default(3),
  price: real().notNull().default(0),
  currency: text().notNull().default('CNY'), // 'CNY', 'USD'
  renewalCycle: text('renewal_cycle').notNull().default('once'), // 'monthly', 'yearly', 'once'
  autoRenew: integer('auto_renew').notNull().default(1), // 1 = true, 0 = false
  notes: text(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
