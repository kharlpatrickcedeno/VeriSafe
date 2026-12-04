// Owner: Luyao
export function acceptAuthenticatedUser(user, sessions, defaultRole) {
  const userId = user?.userId
  if (!Number.isInteger(userId)) {
    throw new Error('The account response did not include a valid user ID.')
  }

  const role = user.role ?? defaultRole
  if (role === 'CAMPUS_USER') {
    sessions.console.setUserId(null)
    sessions.app.setUserId(userId)
    return '/app'
  }
  if (role === 'SECURITY') {
    sessions.app.setUserId(null)
    sessions.console.setUserId(userId)
    return '/console'
  }

  throw new Error('This account role cannot sign in to the app or console.')
}
