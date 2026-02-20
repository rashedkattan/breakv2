import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
    user: {
        username: string
        fullName: string
        role: 'admin' | 'employee'
    } | null
    isAuthenticated: boolean
    login: (username: string, fullName: string, role: 'admin' | 'employee') => void
    logout: () => void
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,
            login: (username, fullName, role) =>
                set({
                    user: { username, fullName, role },
                    isAuthenticated: true,
                }),
            logout: () =>
                set({
                    user: null,
                    isAuthenticated: false,
                }),
        }),
        {
            name: 'auth-storage',
        }
    )
)
