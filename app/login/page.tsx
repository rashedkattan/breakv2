'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'

type LoginTab = 'employee' | 'admin'

export default function LoginPage() {
    console.log('Login Page Mounted')
    const [activeTab, setActiveTab] = useState<LoginTab>('employee')

    const [adminUsername, setAdminUsername] = useState('')
    const [adminPassword, setAdminPassword] = useState('')
    const [adminLoading, setAdminLoading] = useState(false)

    const [employeeUsername, setEmployeeUsername] = useState('')
    const [employeeLoading, setEmployeeLoading] = useState(false)

    const router = useRouter()
    const login = useAuthStore(state => state.login)

    const handleAdminSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setAdminLoading(true)

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: adminUsername, password: adminPassword }),
            })

            const data = await response.json()

            if (!response.ok) {
                toast.error(data.error || 'Login failed')
                setAdminLoading(false)
                return
            }

            login(data.user.username, data.user.fullName, data.user.role)
            toast.success(`Welcome, ${data.user.fullName}!`)
            router.push('/admin/dashboard')
        } catch (error) {
            toast.error('An error occurred. Please try again.')
            setAdminLoading(false)
        }
    }

    const handleEmployeeSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setEmployeeLoading(true)

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: employeeUsername }),
            })

            const data = await response.json()

            if (!response.ok) {
                toast.error(data.error || 'Login failed')
                setEmployeeLoading(false)
                return
            }

            login(data.user.username, data.user.fullName, data.user.role)
            toast.success(`Welcome, ${data.user.fullName}!`)
            router.push('/employee/dashboard')
        } catch (error) {
            toast.error('An error occurred. Please try again.')
            setEmployeeLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-400 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Ramadan Kareem Greeting */}
                <div className="text-center mb-6 animate-fade-in">
                    <div className="flex flex-col items-center justify-center">
                        {/* Simple Ramadan Crescent SVG */}
                        <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-2" style={{ transform: 'scaleX(-1)' }}>
                            <circle cx="30" cy="30" r="28" fill="#F7E9C2" />
                            <path d="M44 30c0 7.732-6.268 14-14 14-2.21 0-4.3-.53-6.12-1.47C31.5 41.5 36 36 36 30c0-6-4.5-11.5-12.12-12.53C25.7 16.53 27.79 16 30 16c7.732 0 14 6.268 14 14z" fill="#F4C542" />
                        </svg>
                        <span className="text-2xl font-bold text-yellow-200 drop-shadow-lg">Ramadan Kareem</span>
                    </div>
                </div>
                {/* Logo/Header */}
                <div className="text-center mb-8 animate-slide-up flex flex-col items-center">
                    <img src="/logo.png" alt="Detroit Axle Logo" className="h-24 w-auto mb-4 drop-shadow-2xl" />
                    <h1 className="text-4xl font-bold text-white mb-2 text-shadow tracking-tight">
                        Break Queue System
                    </h1>
                </div>

                {/* Login Card with Tabs */}
                <div className="bg-white rounded-2xl shadow-hover overflow-hidden animate-slide-up">
                    {/* Tab Navigation */}
                    <div className="flex border-b border-neutral-200">
                        <button
                            onClick={() => setActiveTab('employee')}
                            className={`flex-1 py-4 px-6 font-semibold transition-all ${activeTab === 'employee'
                                ? 'bg-green-50 text-green-700 border-b-2 border-green-600'
                                : 'text-neutral-600 hover:bg-neutral-50'
                                }`}
                        >
                            <div className="flex items-center justify-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" suppressHydrationWarning>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                Employee
                            </div>
                        </button>
                        <button
                            onClick={() => setActiveTab('admin')}
                            className={`flex-1 py-4 px-6 font-semibold transition-all ${activeTab === 'admin'
                                ? 'bg-primary-50 text-primary-700 border-b-2 border-primary-600'
                                : 'text-neutral-600 hover:bg-neutral-50'
                                }`}
                        >
                            <div className="flex items-center justify-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" suppressHydrationWarning>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                                Admin
                            </div>
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="p-8">
                        {/* Employee Login Form */}
                        {activeTab === 'employee' && (
                            <div>
                                <h2 className="text-2xl font-semibold text-neutral-800 mb-2 text-center">
                                    Employee Login
                                </h2>
                                <p className="text-sm text-neutral-600 text-center mb-6">
                                    Quick access - no password needed
                                </p>

                                <form onSubmit={handleEmployeeSubmit} className="space-y-5">
                                    <div>
                                        <label htmlFor="employee-username" className="block text-sm font-medium text-neutral-700 mb-2">
                                            Username
                                        </label>
                                        <input
                                            id="employee-username"
                                            type="text"
                                            value={employeeUsername}
                                            onChange={(e) => setEmployeeUsername(e.target.value)}
                                            className="input"
                                            placeholder="Enter your username"
                                            required
                                            disabled={employeeLoading}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={employeeLoading}
                                        className="btn-primary w-full py-3 text-lg font-semibold bg-green-600 hover:bg-green-700"
                                    >
                                        {employeeLoading ? (
                                            <span className="flex items-center justify-center">
                                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Signing in...
                                            </span>
                                        ) : (
                                            'Sign In'
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* Admin Login Form */}
                        {activeTab === 'admin' && (
                            <div>
                                <h2 className="text-2xl font-semibold text-neutral-800 mb-2 text-center">
                                    Admin Login
                                </h2>
                                <p className="text-sm text-neutral-600 text-center mb-6">
                                    Secure access for administrators
                                </p>

                                <form onSubmit={handleAdminSubmit} className="space-y-5">
                                    <div>
                                        <label htmlFor="admin-username" className="block text-sm font-medium text-neutral-700 mb-2">
                                            Username
                                        </label>
                                        <input
                                            id="admin-username"
                                            type="text"
                                            value={adminUsername}
                                            onChange={(e) => setAdminUsername(e.target.value)}
                                            className="input"
                                            placeholder="Enter your username"
                                            required
                                            disabled={adminLoading}
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="admin-password" className="block text-sm font-medium text-neutral-700 mb-2">
                                            Password
                                        </label>
                                        <input
                                            id="admin-password"
                                            type="password"
                                            value={adminPassword}
                                            onChange={(e) => setAdminPassword(e.target.value)}
                                            className="input"
                                            placeholder="Enter your password"
                                            required
                                            disabled={adminLoading}
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={adminLoading}
                                        className="btn-primary w-full py-3 text-lg font-semibold"
                                    >
                                        {adminLoading ? (
                                            <span className="flex items-center justify-center">
                                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Signing in...
                                            </span>
                                        ) : (
                                            'Sign In'
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-6 text-center text-white/80 text-sm">
                    <p>© 2026 Detroit Axle. All rights reserved.</p>
                    <p className="mt-1">made by <span className="font-semibold">Rashed Kattan (ROYCE)</span></p>
                </div>
            </div>
        </div>
    )
}
