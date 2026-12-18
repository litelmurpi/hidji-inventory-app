export function accountDraftKey(prefix, user) {
  return user?.id || user?.username ? prefix + (user.id || user.username) : null
}

export function migrateAccountDraft(prefix, user) {
  if (!user?.id || !user.username) return
  const previousKey = prefix + user.username
  const key = accountDraftKey(prefix, user)
  if (previousKey === key) return
  const draft = sessionStorage.getItem(previousKey)
  if (draft === null) return
  if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, draft)
  sessionStorage.removeItem(previousKey)
}
