'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import Sidebar, { TabType } from './components/Sidebar'
import EmployeeManagementTab from './components/tabs/EmployeeManagementTab'
import BreakQueueTab from './components/tabs/BreakQueueTab'

import LiveStatusTab from './components/tabs/LiveStatusTab'
import ConversationsTab from './components/tabs/ConversationsTab'
import ReportsTab from './components/tabs/ReportsTab'
import SettingsTab from './components/tabs/SettingsTab'
import AdminNotificationListener from './components/AdminNotificationListener'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
    const { user, logout } = useAuthStore()
    const router = useRouter()
    const [activeTab, setActiveTab] = useState<TabType>('employees')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [playSounds, setPlaySounds] = useState(true)
    const { playNotification } = useSoundNotification()
    const [globalExceededCount, setGlobalExceededCount] = useState(0)

    useEffect(() => {
        const checkExceeded = async () => {
            try {
                const response = await fetch('/api/breaks/active')
                if (response.ok) {
                    const data = await response.json()
                    const breaks = data.employees || []
                    const now = Date.now()
                    const count = breaks.filter((b: any) => {
                        // Use startedAtRaw if avail, or startedAt if ISO
                        const startStr = b.startedAtRaw || b.startedAt
                        if (!startStr) return false
                        const start = new Date(startStr).getTime()
                        return (now - start) > (b.duration * 60 * 1000)
                    }).length
                    setGlobalExceededCount(count)
                }
            } catch (e) { console.error(e) }
        }
        checkExceeded()
        const i = setInterval(checkExceeded, 1000)
        return () => clearInterval(i)
    }, [])

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch('/api/settings')
                if (response.ok) {
                    const contentType = response.headers.get('content-type')
                    if (contentType && contentType.includes('application/json')) {
                        const data = await response.json()
                        setPlaySounds(data.playSounds)
                    }
                }
            } catch (error) {
                console.error('Failed to fetch settings')
            }
        }
        fetchSettings()
        const interval = setInterval(fetchSettings, 5000)
        return () => clearInterval(interval)
    }, [])

    const handleTestNotification = () => {
        console.log('[Dashboard] Manual notification test triggered')
        playNotification(playSounds)
        toast.success(playSounds ? 'Notification test successful! If you hear a sound and see this, the system is working.' : 'Notification test successful! Sound is muted in settings, so no audio played.', {
            duration: 5000,
        })
    }

    useEffect(() => {
        if (!user || user.role !== 'admin') {
            router.push('/login')
        }
    }, [user, router])

    const handleLogout = () => {
        logout()
        router.push('/login')
    }

    const renderTabContent = () => {
        switch (activeTab) {
            case 'employees':
                return <EmployeeManagementTab />
            case 'queue':
                return <BreakQueueTab />

            case 'status':
                return <LiveStatusTab playSounds={playSounds} />
            case 'chat':
                return <ConversationsTab />
            case 'reports':
                return <ReportsTab />
            case 'settings':
                return <SettingsTab />
            default:
                return <EmployeeManagementTab />
        }
    }

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }


    // Global active break tracking for header warning (if not using context, fetch locally or move listener logic up)
    // Actually, simple solution: Let's use the AdminNotificationListener for sound/toasts (done).
    // For the "Banner", user said "show to the admin anything". 
    // The Toast is "anything". 
    // But a persistent Red Bar in the header is better.
    // I can fetch active breaks here in Dashboard too, or make a hook that runs globally.
    // Let's keep it simple: Adding a polling check here for the banner state.



    return (
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
            {/* Sidebar */}
            <Sidebar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                collapsed={false}
                onToggleCollapse={() => { }}
            />

            {/* Main Content */}
            <div className="ml-64">
                {/* Top Header */}
                <header className="bg-white shadow-sm border-b border-neutral-200 sticky top-0 z-30 dark:bg-neutral-900 dark:border-neutral-800">
                    <div className="px-8 py-4 flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <img src="/logo.png" alt="Detroit Axle" className="h-12 w-auto object-contain" />
                            <div>
                                <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-50 tracking-tight">Break Queue</h1>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">Admin Control Panel</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-right">
                                <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{user.fullName}</p>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">Administrator</p>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="btn-outline text-sm"
                            >
                                Logout
                            </button>
                            <button
                                onClick={handleTestNotification}
                                className="p-2 text-neutral-400 hover:text-primary-600 transition-colors"
                                title="Test Notification System"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                </svg>
                            </button>
                        </div>
                    </div>
                    {/* Global Warning Banner */}
                    {globalExceededCount > 0 && (
                        <div className="bg-red-600 text-white px-8 py-2 flex items-center justify-between animate-pulse">
                            <div className="flex items-center gap-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <span className="font-medium">
                                    Warning: {globalExceededCount} employee(s) have exceeded their break time limit!
                                </span>
                            </div>
                            <button
                                onClick={() => setActiveTab('status')}
                                className="text-xs bg-white text-red-600 px-3 py-1 rounded-full font-bold hover:bg-red-50"
                            >
                                View Live Status
                            </button>
                        </div>
                    )}
                </header>

                <AdminNotificationListener />

                {/* Tab Content */}
                <main className="p-8">
                    {renderTabContent()}
                </main>
            </div>
        </div>
    )
}
