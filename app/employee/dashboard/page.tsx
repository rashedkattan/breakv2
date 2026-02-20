'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'
import ChatWidget from './components/ChatWidget'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'
import { usePreciseTimer } from '@/app/hooks/usePreciseTimer'
import { useSoundAlert } from '@/app/hooks/useSoundAlert'

interface EmployeeData {
    username: string
    fullName: string
    remainingTime: number
    quickBreaksUsed: number
    status: 'available' | 'in-queue' | 'in-break' | 'cooldown' | 'timed-out'
    lastBreakEnd: string | null
    backgroundUrl: string | null
}

interface MyStatus {
    status: string
    queuePosition: number | null
    requestId: string | null
    estimatedWaitTime: string | null
    breakTimeRemaining: number | null
    breakStartTime?: string | null
    breakEndTime?: string | null
}

function TotalAllowanceTimer({ remainingMinutes, breakStartTime }: { remainingMinutes: number, breakStartTime: string }) {
    const targetDate = new Date(new Date(breakStartTime).getTime() + remainingMinutes * 60 * 1000).toISOString()
    const { display, isOverdue } = usePreciseTimer(targetDate)

    return (
        <>
            <p className={`text-4xl font-bold ${isOverdue ? 'text-red-600 dark:text-red-400 animate-pulse' : 'text-primary-600 dark:text-primary-400'}`}>
                {display}
            </p>
            <p className={`text-sm ${isOverdue ? 'text-red-600 font-bold' : 'text-neutral-600 dark:text-neutral-400'}`}>
                {isOverdue ? 'EXCEEDED' : 'minutes remaining'}
            </p>
        </>
    )
}

export default function EmployeeDashboard() {
    const { user, logout } = useAuthStore()
    const { theme, setTheme, resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const router = useRouter()
    const [employeeData, setEmployeeData] = useState<EmployeeData | null>(null)
    const [myStatus, setMyStatus] = useState<MyStatus | null>(null)
    const [loading, setLoading] = useState(true)
    const [backgroundUrl, setBackgroundUrl] = useState('')
    // const [timerDisplay, setTimerDisplay] = useState<string | null>(null) // Removed
    const [systemSettings, setSystemSettings] = useState<{ maintenanceMode: boolean, quickBreaksEnabled: boolean, playSounds: boolean, globalCooldown: number } | null>(null)
    const isPerformingActionRef = useRef(false)

    // New Timer Logic
    const breakTarget = myStatus?.breakEndTime || null
    const { display: breakTimerDisplay, isOverdue: isBreakOverdue } = usePreciseTimer(breakTarget)

    // Cooldown Logic
    // We assume lastBreakEnd is a time string e.g. "10:30 AM" or ISO.
    // If it's time string only, it's risky for creating Date object directly if not formatted.
    // But `new Date("10:30 AM")` works in Chrome usually (treated as today).
    // Ideally we want ISO.
    // Let's assume it works or we might need to handle it.
    // If Global Cooldown is set:
    const cooldownTarget = systemSettings && employeeData?.lastBreakEnd && employeeData.status === 'cooldown'
        ? (() => {
            const end = new Date(employeeData.lastBreakEnd).getTime()
            if (isNaN(end)) return null
            return new Date(end + systemSettings.globalCooldown * 60 * 1000).toISOString()
        })()
        : null

    const { display: cooldownDisplay } = usePreciseTimer(cooldownTarget)

    // Sound Alert
    useSoundAlert(myStatus?.status === 'in-break' && isBreakOverdue)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (!user || user.role !== 'employee') {
            router.push('/login')
            return
        }
        fetchEmployeeData()
        fetchMyStatus()
        fetchSystemSettings()

        // Poll for updates every 5 seconds to reduce backend load
        const interval = setInterval(() => {
            fetchEmployeeData()
            fetchMyStatus()
            fetchSystemSettings()
        }, 5000)
        return () => clearInterval(interval)
    }, [user, router])





    const fetchEmployeeData = async () => {
        // Skip polling if we're in the middle of an action
        if (isPerformingActionRef.current) return

        try {
            const response = await fetch('/api/employees')
            const data = await response.json()
            const employee = data.employees?.find((e: EmployeeData) => e.username === user?.username)

            if (employee) {
                setEmployeeData(employee)
            }
        } catch (error) {
            console.error('Failed to load employee data:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchMyStatus = async () => {
        if (!user?.username) return
        // Skip polling if we're in the middle of an action
        if (isPerformingActionRef.current) return

        try {
            const response = await fetch(`/api/breaks/my-status?username=${user.username}`)
            if (response.ok) {
                const data = await response.json()
                setMyStatus(data)
            }
        } catch (error) {
            console.error('Failed to load status')
        }
    }

    const fetchSystemSettings = async () => {
        try {
            const response = await fetch('/api/settings')
            if (response.ok) {
                const contentType = response.headers.get('content-type')
                if (contentType && contentType.includes('application/json')) {
                    const data = await response.json()
                    setSystemSettings(data)
                }
            }
        } catch (error) {
            console.error('Failed to load system settings')
        }
    }

    const handleRequestBreak = async (duration: number, type: 'regular' | 'quick') => {
        if (!employeeData) {
            toast.error('Employee data not loaded. Please refresh.');
            return;
        }

        if (type === 'regular' && employeeData.remainingTime < duration) {
            toast.error('Insufficient break time remaining');
            return;
        }

        // Block polling during this action
        isPerformingActionRef.current = true

        // Optimistic Update
        const previousStatus = employeeData.status
        setEmployeeData({ ...employeeData, status: 'in-queue' })
        // Set temporary status to show queue card immediately
        setMyStatus({
            status: 'in-queue',
            queuePosition: null, // Will show "Status check pending..." temporarily
            requestId: null,
            estimatedWaitTime: 'Calculating...',
            breakTimeRemaining: null
        })

        try {
            const response = await fetch('/api/breaks/request', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user?.username,
                    duration,
                    type,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                // Revert on error
                setEmployeeData({ ...employeeData, status: previousStatus })
                setMyStatus(null)
                toast.error(data.error || 'Failed to request break')
                return
            }

            toast.success('Break request submitted!')
        } catch (error) {
            // Revert on error
            setEmployeeData({ ...employeeData, status: previousStatus })
            setMyStatus(null)
            toast.error('Failed to request break')
        } finally {
            // Unblock polling and fetch fresh data
            isPerformingActionRef.current = false
            await fetchEmployeeData()
            await fetchMyStatus()
        }
    }

    const handleCancelRequest = async () => {
        if (!user?.username) {
            toast.error('User not loaded. Please refresh.');
            return;
        }

        // If we have a requestId, use it. If not, we still send the request to force cancel.
        const requestId = myStatus?.requestId || null;

        if (!confirm(requestId ? 'Are you sure you want to cancel your break request?' : 'You seem to be stuck in queue without a valid request. Force cancel?')) {
            toast('Cancel action aborted.');
            return;
        }

        // Block polling during this action
        isPerformingActionRef.current = true

        // Optimistic Update
        const previousStatus = employeeData?.status
        const previousMyStatus = myStatus
        if (employeeData) setEmployeeData({ ...employeeData, status: 'available' })
        setMyStatus(null)

        try {
            const response = await fetch('/api/breaks/cancel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    requestId: requestId,
                    username: user.username,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                // Revert
                if (employeeData && previousStatus) setEmployeeData({ ...employeeData, status: previousStatus })
                setMyStatus(previousMyStatus)
                toast.error(data.error || 'Failed to cancel request')
                return
            }

            toast.success('Break request cancelled')
        } catch (error) {
            // Revert
            if (employeeData && previousStatus) setEmployeeData({ ...employeeData, status: previousStatus })
            setMyStatus(previousMyStatus)
            toast.error('Failed to cancel request')
        } finally {
            // Unblock polling and fetch fresh data
            isPerformingActionRef.current = false
            await fetchEmployeeData()
            await fetchMyStatus()
        }
    }

    const handleEndBreak = async () => {
        if (!user?.username) {
            toast.error('User not loaded. Please refresh.');
            return;
        }

        if (!confirm('Are you sure you want to end your break early?')) {
            toast('End break action aborted.');
            return;
        }

        // Block polling during this action
        isPerformingActionRef.current = true

        // Optimistic Update
        const previousStatus = employeeData?.status
        // Assuming end break makes them available (or cooldown, but let's assume available/cooldown logic handles itself on refetch)
        // Usually goes to cooldown? Let's check logic. Actually server sets cooldown.
        // For 'instant' feel, setting to available is 'okay' or maybe 'cooldown'?
        // The safest visual change is to just remove the 'On Break' UI.
        // Let's set status to 'available' for now, blocking the 'On Break' card.
        if (employeeData) setEmployeeData({ ...employeeData, status: 'available' })

        try {
            const response = await fetch('/api/breaks/end', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                // Revert
                if (employeeData && previousStatus) setEmployeeData({ ...employeeData, status: previousStatus })
                toast.error(data.error || 'Failed to end break')
                return
            }

            toast.success('Break ended successfully')
        } catch (error) {
            // Revert
            if (employeeData && previousStatus) setEmployeeData({ ...employeeData, status: previousStatus })
            toast.error('Failed to end break')
        } finally {
            // Unblock polling and fetch fresh data
            isPerformingActionRef.current = false
            await fetchEmployeeData()
            await fetchMyStatus()
        }
    }

    const handleUpdateBackground = async () => {
        try {
            const response = await fetch('/api/employees', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user?.username,
                    updates: { backgroundUrl },
                }),
            })

            if (!response.ok) {
                toast.error('Failed to update background')
                return
            }

            toast.success('Background updated!')
            fetchEmployeeData()
        } catch (error) {
            toast.error('Failed to update background')
        }
    }

    const handleLogout = () => {
        logout()
        router.push('/login')
    }

    const canRequestBreak = () => {
        if (!employeeData || !systemSettings) return false
        if (systemSettings.maintenanceMode) return false
        return employeeData.status === 'available'
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    const dashboardStyle = employeeData?.backgroundUrl
        ? { backgroundImage: `url(${employeeData.backgroundUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : {}

    return (
        <div className="min-h-screen" style={dashboardStyle}>
            {/* Theme Toggle - Top Left */}
            <div className="fixed top-4 left-4 z-50">
                <button
                    onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                    className="p-3 rounded-full bg-white/90 backdrop-blur shadow-soft hover:shadow-card transition-all dark:bg-neutral-800/90 dark:text-neutral-50"
                    title={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                >
                    {mounted && resolvedTheme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
            </div>

            {/* Overlay for better text visibility */}
            <div className="min-h-screen bg-black/40 backdrop-blur-sm dark:bg-black/60">
                {/* Header */}
                <header className="bg-white/90 backdrop-blur shadow-soft dark:bg-neutral-900/90 dark:border-b dark:border-neutral-700">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <img src="/logo.png" alt="Detroit Axle" className="h-12 w-auto object-contain" />
                                <div>
                                    <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-50 tracking-tight">Break Queue</h1>
                                    <p className="text-sm text-neutral-600 dark:text-neutral-400">Employee Dashboard</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="text-neutral-700 dark:text-neutral-300 flex items-center gap-2">
                                    Welcome, {user?.fullName}
                                    <span className="ml-2 text-yellow-700 dark:text-yellow-200 font-semibold text-sm">Ramadan Kareem!</span>
                                </span>
                                <button onClick={handleLogout} className="btn-outline">
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Status Card */}
                    <div className="card mb-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">Current Status</h2>
                            <span className={`badge text-lg px-4 py-2 ${employeeData?.status === 'available' ? 'badge-success' :
                                employeeData?.status === 'in-queue' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200' :
                                    employeeData?.status === 'in-break' ? 'badge-warning dark:bg-orange-900/30 dark:text-orange-200' :
                                        employeeData?.status === 'cooldown' ? 'badge-info dark:bg-blue-900/30 dark:text-blue-200' :
                                            'badge-error dark:bg-red-900/30 dark:text-red-200'
                                }`}>
                                {employeeData?.status?.toUpperCase().replace('-', ' ')}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center p-4 bg-neutral-50 dark:bg-neutral-900/50 rounded-lg">
                                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Break Time Remaining</p>
                                {(() => {
                                    // Calculate target time for total daily allowance
                                    // Target = BreakStart + (RemainingTime * 60 * 1000)
                                    // Only if currently on break. Otherwise just show static remaining.
                                    // However, remainingTime in DB is static until break ends.

                                    const isOnBreak = employeeData?.status === 'in-break'
                                    const breakStart = myStatus?.breakStartTime

                                    // If available or not on break, show static
                                    if (!isOnBreak || !breakStart) {
                                        return (
                                            <>
                                                <p className="text-4xl font-bold text-primary-600 dark:text-primary-400">{employeeData?.remainingTime}</p>
                                                <p className="text-sm text-neutral-600 dark:text-neutral-400">minutes</p>
                                            </>
                                        )
                                    }

                                    // If on break, calculate dynamic
                                    const targetTime = new Date(new Date(breakStart).getTime() + (employeeData?.remainingTime || 0) * 60 * 1000).toISOString()
                                    // We need to render a component or use a hook value. 
                                    // Since this is inside render, we can't call hook conditionally if we weren't careful.
                                    // But we already have `breakTarget` alias `myStatus?.breakEndTime` used in line 47.
                                    // That was for the *scheduled* break end (15 mins). 
                                    // We want the *allowance* end.

                                    // Let's create a dedicated component for this to use the hook cleanly or assume the hook can handle it.
                                    // Actually, we can reuse `usePreciseTimer` if we hoist the calculation.
                                    // Let's create a definition above.
                                    return <TotalAllowanceTimer remainingMinutes={employeeData?.remainingTime || 0} breakStartTime={breakStart} />
                                })()}
                            </div>
                            <div className="text-center p-4 bg-neutral-50 dark:bg-neutral-900/50 rounded-lg">
                                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-1">Quick Breaks Used</p>
                                <p className="text-4xl font-bold text-secondary-400 dark:text-secondary-300">{employeeData?.quickBreaksUsed}</p>
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">today</p>
                            </div>
                        </div>
                    </div>

                    {/* Queue Status - Shows when in queue */}
                    {employeeData?.status === 'in-queue' && (
                        <div className="card mb-6 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-300 dark:border-yellow-700/50">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-xl font-semibold text-yellow-900 dark:text-yellow-100">In Queue</h3>
                                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                        {myStatus?.queuePosition
                                            ? 'Your break request is pending approval'
                                            : 'Status check pending or request lost...'}
                                    </p>
                                </div>
                                <div className="text-center">
                                    <div className="text-4xl font-bold text-yellow-800 dark:text-yellow-200">
                                        {myStatus?.queuePosition ? `#${myStatus.queuePosition}` : '-'}
                                    </div>
                                    <div className="text-xs text-yellow-600 dark:text-yellow-400">Position</div>
                                </div>
                            </div>
                            {myStatus?.estimatedWaitTime && (
                                <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-3">
                                    Estimated wait: <strong>{myStatus.estimatedWaitTime}</strong>
                                </p>
                            )}
                            <button
                                onClick={handleCancelRequest}
                                className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg transition-colors"
                            >
                                {myStatus?.requestId ? 'Cancel Request' : 'Force Cancel (Stuck)'}
                            </button>
                        </div>
                    )}

                    {/* On Break Status - Shows when on break */}
                    {employeeData?.status === 'in-break' && myStatus?.breakTimeRemaining !== null && (
                        <div className="card mb-6 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300 dark:border-blue-700/50">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-xl font-semibold text-blue-900 dark:text-blue-100">On Break</h3>
                                    <p className="text-sm text-blue-700 dark:text-blue-300">Enjoy your break!</p>
                                </div>
                                <div className="text-center">
                                    <div className="text-4xl font-bold text-blue-800 dark:text-blue-200">
                                        {breakTimerDisplay || `${myStatus?.breakTimeRemaining} min`}
                                    </div>
                                    <div className="text-xs text-blue-600 dark:text-blue-400">
                                        {isBreakOverdue ? 'OVERDUE' : 'time remaining'}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={handleEndBreak}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
                            >
                                End Break
                            </button>
                        </div>
                    )}

                    {/* Break Request Buttons */}
                    <div className="card mb-6">
                        <h3 className="text-xl font-semibold mb-4 dark:text-neutral-50">Request Break</h3>

                        <div className="mb-6">
                            <h4 className="font-medium text-neutral-700 dark:text-neutral-300 mb-3">Regular Break (15 minutes)</h4>
                            <button
                                onClick={() => handleRequestBreak(15, 'regular')}
                                disabled={!canRequestBreak() || (employeeData?.remainingTime || 0) < 15}
                                className="btn-primary w-full py-3 text-lg"
                            >
                                Request 15-Minute Break
                            </button>
                        </div>

                        <div>
                            <h4 className="font-medium text-neutral-700 dark:text-neutral-300 mb-3">Quick Breaks</h4>
                            <div className="grid grid-cols-3 gap-3">
                                <button
                                    onClick={() => handleRequestBreak(2, 'quick')}
                                    disabled={!canRequestBreak() || !systemSettings?.quickBreaksEnabled}
                                    className="btn-secondary py-3"
                                >
                                    2 min
                                </button>
                                <button
                                    onClick={() => handleRequestBreak(5, 'quick')}
                                    disabled={!canRequestBreak() || !systemSettings?.quickBreaksEnabled}
                                    className="btn-secondary py-3"
                                >
                                    5 min
                                </button>
                                <button
                                    onClick={() => handleRequestBreak(10, 'quick')}
                                    disabled={!canRequestBreak() || !systemSettings?.quickBreaksEnabled}
                                    className="btn-secondary py-3"
                                >
                                    10 min
                                </button>
                            </div>
                        </div>

                        {!canRequestBreak() && (
                            <div className="mt-4 p-3 bg-warning/10 dark:bg-orange-900/20 rounded-lg">
                                <p className="text-sm text-orange-800 dark:text-orange-200 text-center font-medium">
                                    {systemSettings?.maintenanceMode && 'System maintenance is active. Break requests are temporarily disabled.'}
                                    {!systemSettings?.maintenanceMode && employeeData?.status === 'in-queue' && 'Break request pending - check queue status above'}
                                    {!systemSettings?.maintenanceMode && employeeData?.status === 'in-break' && 'You are currently on break'}
                                    {!systemSettings?.maintenanceMode && employeeData?.status === 'cooldown' && `You are in cooldown period (${cooldownDisplay} remaining)`}
                                    {!systemSettings?.maintenanceMode && employeeData?.status === 'timed-out' && 'You have been timed out by admin'}
                                </p>
                            </div>
                        )}

                        {!systemSettings?.quickBreaksEnabled && systemSettings?.maintenanceMode === false && (
                            <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                                <p className="text-xs text-blue-700 dark:text-blue-300 text-center">
                                    Quick breaks are currently disabled by management. Regular breaks are still available.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Background Settings */}
                    <div className="card">
                        <h3 className="text-xl font-semibold mb-4 dark:text-neutral-50">Dashboard Background</h3>
                        <div className="flex gap-3">
                            <input
                                type="url"
                                value={backgroundUrl}
                                onChange={(e) => setBackgroundUrl(e.target.value)}
                                className="input flex-1"
                                placeholder="Enter image URL (e.g., from Imgur)"
                            />
                            <button
                                onClick={handleUpdateBackground}
                                className="btn-primary"
                            >
                                Update
                            </button>
                        </div>
                        <p className="text-xs text-neutral-500 mt-2">
                            Use a direct image URL from services like Imgur, Google Drive, or any public image link
                        </p>
                    </div>
                </main>

                {/* Chat Widget */}
                {user && <ChatWidget username={user.username} fullName={user.fullName} />}
            </div>
        </div>
    )
}
