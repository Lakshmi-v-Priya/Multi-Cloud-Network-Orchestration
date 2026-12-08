
export const ROLES = {
  ADMIN: 'admin',
  DEVELOPER: 'developer',
  VIEWER: 'viewer',
}

// Pages each role is allowed to access.
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    '/dashboard',
    '/intents',
    '/intents/new',
    '/comparison',
    '/cost-analysis',
    '/aws-pricing',
    '/optimization',
    '/networking',
    '/orchestration',
    '/deployments',
    '/monitoring',
    '/reports',
    '/settings',
    '/users',
  ],

  [ROLES.DEVELOPER]: [
    '/dashboard',
    '/intents',
    '/intents/new',
    '/comparison',
    '/cost-analysis',
    '/aws-pricing',
    '/optimization',
    '/networking',
    '/orchestration',
    '/deployments',
    '/monitoring',
    '/reports',
  ],

  [ROLES.VIEWER]: [
    '/dashboard',
    '/monitoring',
    '/reports',
  ],
}

export function hasRouteAccess(role, path) {
  const allowedRoutes = ROLE_PERMISSIONS[role] || []

  return allowedRoutes.includes(path)
}
