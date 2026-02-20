'use client'

import { useEffect, useState } from 'react'
import DailyStatsTable from '../DailyStatsTable'
import { useActiveBreaks } from '@/app/hooks/useActiveBreaks'

// ... existing imports ...
import ActiveBreakRow from './ActiveBreakRow'
import { usePreciseTimer } from '@/app/hooks/usePreciseTimer'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'

interface EmployeeStatus {
    username: string
    fullName: string
    status: 'available' | 'in-queue' | 'in-break' | 'cooldown' | 'timed-out'
    remainingTime: number
    queuePosition?: number
    cooldownRemaining?: number
    cooldownEndsAt?: string
    lastActivity: string
}

interface LiveStatusTabProps {
    playSounds: boolean
}

function CooldownTimer({ endsAt }: { endsAt: string }) {
    const { display } = usePreciseTimer(endsAt)
    return <span className="text-orange-600 dark:text-orange-400 font-medium font-mono">{display}</span>
}

function RealTimeRemaining({
    storedRemainingMinutes,
    breakStartTime
}: {
    storedRemainingMinutes: number,
    breakStartTime: string
}) {
    // Calculate when the allowance will run out (or ran out)
    // Target = Start + (StoredMinutes * 60 * 1000)
    const targetDate = breakStartTime
        ? new Date(new Date(breakStartTime).getTime() + storedRemainingMinutes * 60 * 1000).toISOString()
        : null

    const { display, isOverdue } = usePreciseTimer(targetDate)

    if (!breakStartTime) return <span>{storedRemainingMinutes} min</span>

    return (
        <span className={`font-mono font-medium ${isOverdue ? 'text-red-600 dark:text-red-400 font-bold' : 'text-neutral-900 dark:text-neutral-100'}`}>
            {display} {isOverdue ? '(Exceeded)' : ''}
        </span>
    )
}

export default function LiveStatusTab({ playSounds }: LiveStatusTabProps) {
    const [employees, setEmployees] = useState<EmployeeStatus[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterStatus, setFilterStatus] = useState<string>('all')
    const { activeBreaks } = useActiveBreaks()
    const { playNotification } = useSoundNotification()

    // Track exceeded breaks
    const [exceededBreakIds, setExceededBreakIds] = useState<Set<string>>(new Set())

    // Robustly track exceeded breaks based on activeBreaks data directly
    useEffect(() => {
        if (!activeBreaks) {
            console.log('[LiveStatusTab] activeBreaks is null/undefined')
            return
        }
        console.log('[LiveStatusTab] Checking activeBreaks:', activeBreaks)

        const newExceededIds = new Set<string>()

        activeBreaks.forEach((breakData: any) => {
            if (breakData.startedAtRaw) {
                const start = new Date(breakData.startedAtRaw).getTime()
                const durationMs = breakData.duration * 60 * 1000
                const now = Date.now()
                // If elapsed > duration, it is exceeded.
                if (now - start > durationMs) {
                    newExceededIds.add(breakData.id)
                    console.log(`[LiveStatusTab] Break exceeded: ${breakData.username}. Elapsed: ${(now - start) / 60000} min, Limit: ${breakData.duration} min`)
                } else {
                    console.log(`[LiveStatusTab] Break OK: ${breakData.username}. Elapsed: ${(now - start) / 60000} min`)
                }
            } else {
                console.warn('[LiveStatusTab] Missing startedAtRaw for break:', breakData)
            }
        })

        setExceededBreakIds(prev => {
            // Check if we have any NEW exceeded break that wasn't in the previous set
            const hasNewExceeded = [...newExceededIds].some(id => !prev.has(id))

            if (hasNewExceeded) {
                console.log('[LiveStatusTab] playing notification sound for exceeded break. playSounds=', playSounds)
                playNotification(playSounds)
            }

            // Return new set if different
            if (newExceededIds.size !== prev.size || hasNewExceeded || [...prev].some(id => !newExceededIds.has(id))) {
                return newExceededIds
            }
            return prev
        })
    }, [activeBreaks, playSounds, playNotification])

    // These handlers are now no-ops as state is derived internally, but kep for props compatibility if strictly needed
    // Actually, we can just remove them and update where they are used.
    // For now, let's keep empty functions to avoid breaking the render call below where they are passed.
    const handleBreakExceeded = (id: string) => { }
    const handleBreakResolved = (id: string) => { }

    useEffect(() => {
        fetchEmployeeStatus()
        // Auto-refresh every 1 second for real-time updates
        const interval = setInterval(fetchEmployeeStatus, 1000)
        return () => clearInterval(interval)
    }, [])



    const fetchEmployeeStatus = async () => {
        try {
            console.log('[LiveStatusTab] Fetching employee status...')
            const response = await fetch('/api/employees/status')
            if (response.ok) {
                const data = await response.json()
                console.log('[LiveStatusTab] Fetched status success, count:', data.employees?.length)
                setEmployees(data.employees || [])
            } else {
                console.error('[LiveStatusTab] Failed to fetch status:', response.status)
            }
            setLoading(false)
        } catch (error) {
            console.error('Failed to load employee status logs:', error)
            setEmployees([])
            setLoading(false)
        }
    }

    const getStatusBadge = (status: EmployeeStatus['status'], isExceededAllowance: boolean) => {
        if (isExceededAllowance) {
            return { color: 'bg-red-100 text-red-800 animate-pulse', label: 'Exceeded', icon: '🔴' }
        }

        const badges = {
            'available': { color: 'bg-green-100 text-green-800', label: 'Available', icon: '🟢' },
            'in-queue': { color: 'bg-yellow-100 text-yellow-800', label: 'In Queue', icon: '🟡' },
            'in-break': { color: 'bg-blue-100 text-blue-800', label: 'On Break', icon: '🔵' },
            'cooldown': { color: 'bg-orange-100 text-orange-800', label: 'Cooldown', icon: '🟠' },
            'timed-out': { color: 'bg-red-100 text-red-800', label: 'Timed Out', icon: '🔴' },
        }
        return badges[status] || badges['available']
    }

    const filteredEmployees = employees
        .filter(emp =>
            (emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                emp.username.toLowerCase().includes(searchTerm.toLowerCase())) &&
            (filterStatus === 'all' || emp.status === filterStatus)
        )

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Live Status Overview</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                    Real-time monitoring of active breaks and employee status.
                </p>
            </div>

            {/* Daily Stats Table - Moved to Top for visibility */}
            <DailyStatsTable />
            <hr className="border-neutral-200 dark:border-neutral-800" />

            {/* Exceeded Break Warning Banner */}
            {exceededBreakIds.size > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-r shadow-sm animate-pulse-slow">
                    <div className="flex items-start">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                                Break Limit Exceeded
                            </h3>
                            <div className="mt-1 text-sm text-red-700 dark:text-red-300">
                                <p>
                                    {exceededBreakIds.size} employee{exceededBreakIds.size > 1 ? 's' : ''} {exceededBreakIds.size > 1 ? 'have' : 'has'} exceeded their break duration. Please review active breaks.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Active Breaks Section */}
            {activeBreaks.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-50 flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                        </span>
                        Active Breaks ({activeBreaks.length})
                    </h3>

                    <div className="card overflow-hidden p-0 dark:bg-neutral-900 dark:border-neutral-800">
                        <table className="w-full">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Employee</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Type</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Start Time</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Duration</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-neutral-500 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-800">
                                {activeBreaks.map((breakData: any) => (
                                    <ActiveBreakRow
                                        key={breakData.id}
                                        breakData={breakData}
                                        onExceeded={handleBreakExceeded}
                                        onResolved={handleBreakResolved}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}



            <hr className="border-neutral-200 dark:border-neutral-800" />

            {/* Employee Filters */}
            <div className="space-y-4">
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-50">Employee List</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="card">
                        <input
                            type="text"
                            placeholder="Search by name or username..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="input w-full"
                        />
                    </div>

                    <div className="card">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="input w-full"
                        >
                            <option value="all">All Statuses</option>
                            <option value="available">Available</option>
                            <option value="in-queue">In Queue</option>
                            <option value="in-break">On Break</option>
                            <option value="cooldown">Cooldown</option>
                            <option value="timed-out">Timed Out</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Status Grid Table */}
            <div className="card overflow-hidden p-0 dark:bg-neutral-900 dark:border-neutral-800">
                <table className="w-full">
                    <thead className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-700">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Employee
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Details
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Break Time Remaining
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Last Activity
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-800">
                        {filteredEmployees.map((employee) => {
                            // Find active break for this employee to get start time
                            const activeBreak = activeBreaks.find((b: any) => b.username === employee.username)

                            // Check if exceeded allowance
                            let isExceededAllowance = false
                            if (activeBreak && activeBreak.startedAtRaw) {
                                const start = new Date(activeBreak.startedAtRaw).getTime()
                                const allowedDurationMs = employee.remainingTime * 60 * 1000
                                const elapsed = Date.now() - start
                                if (allowedDurationMs - elapsed < 0) {
                                    isExceededAllowance = true
                                }
                            }

                            const statusInfo = getStatusBadge(employee.status, isExceededAllowance)

                            return (
                                <tr key={employee.username} className={`hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors ${isExceededAllowance ? 'bg-red-50 dark:bg-red-900/10' : ''}`}>
                                    <td className="px-6 py-4">
                                        <div>
                                            <div className="font-medium text-neutral-900 dark:text-neutral-100">{employee.fullName}</div>
                                            <div className="text-sm text-neutral-500 dark:text-neutral-400">@{employee.username}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusInfo.color}`}>
                                            {statusInfo.label}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                                        {employee.status === 'in-queue' && employee.queuePosition && (
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">Position #{employee.queuePosition}</span>
                                        )}
                                        {employee.status === 'cooldown' && (
                                            employee.cooldownEndsAt ? (
                                                <CooldownTimer endsAt={employee.cooldownEndsAt} />
                                            ) : (
                                                <span className="text-orange-600 dark:text-orange-400 font-medium">{employee.cooldownRemaining ? `${employee.cooldownRemaining}m` : 'Active'}</span>
                                            )
                                        )}
                                        {employee.status === 'in-break' && (
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">Active Break</span>
                                        )}
                                        {(employee.status === 'available' || employee.status === 'timed-out') && (
                                            <span className="text-neutral-500 dark:text-neutral-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                                        {employee.status === 'in-break' && activeBreak && activeBreak.startedAtRaw ? (
                                            <RealTimeRemaining
                                                storedRemainingMinutes={employee.remainingTime}
                                                breakStartTime={activeBreak.startedAtRaw}
                                            />
                                        ) : (
                                            <span>{employee.remainingTime} min</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                                        {employee.lastActivity || 'N/A'}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>

                {filteredEmployees.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-neutral-500 dark:text-neutral-400">
                            {searchTerm || filterStatus !== 'all'
                                ? 'No employees match your filters'
                                : 'No employees found'}
                        </p>
                    </div>
                )}
            </div>

            {/* Statistics Summary */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="card text-center">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {employees.filter(e => e.status === 'available').length}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Available</div>
                </div>
                <div className="card text-center">
                    <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                        {employees.filter(e => e.status === 'in-queue').length}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">In Queue</div>
                </div>
                <div className="card text-center">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {employees.filter(e => e.status === 'in-break').length}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">On Break</div>
                </div>
                <div className="card text-center">
                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                        {employees.filter(e => e.status === 'cooldown').length}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Cooldown</div>
                </div>
                <div className="card text-center">
                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {employees.filter(e => e.status === 'timed-out').length}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Timed Out</div>
                </div>
            </div>
        </div>
    )
}
