// Owner: Luyao — Accounts (registration, login/logout, password recovery, edit account). Branch: feature/user-auth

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
  ],
  phoneTabs: [],
  consoleNav: [],
}

export default account
