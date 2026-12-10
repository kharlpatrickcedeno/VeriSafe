// Owner: Luyao — Accounts (registration, login/logout, password recovery/change, edit account). Branch: feature/user-auth

import { UserRound } from 'lucide-react'
import { AccountPage } from './AccountPage'
import { ForgotPasswordPage } from './ForgotPasswordPage'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

const account = {
  id: 'account',
  name: 'Accounts',
  owner: 'Luyao',
  routes: [
    { path: '/login', element: <LoginPage />, surface: 'public', label: 'Sign in' },
    { path: '/register', element: <RegisterPage />, surface: 'public' },
    { path: '/forgot-password', element: <ForgotPasswordPage />, surface: 'public' },
    { path: '/app/account', element: <AccountPage />, surface: 'app', label: 'Account' },
    { path: '/console/account', element: <AccountPage />, surface: 'console', label: 'Account' },
  ],
  phoneTabs: [
    { to: '/app/account', label: 'Account', icon: UserRound, order: 90 },
  ],
  consoleNav: [
    { to: '/console/account', label: 'Account', icon: UserRound, order: 90 },
  ],
}

export default account
