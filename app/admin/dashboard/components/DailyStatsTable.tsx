'use client'

import { useEffect, useState } from 'react'

interface DailyStat {
    username: string
    fullName: string
    allowance: number
    totalUsed: number
    totalExceeded: number
    remainingCalculated: number
    remainingStored: number
    isExceeded: boolean
}

export default function DailyStatsTable() {
    const [stats, setStats] = useState<DailyStat[]>([])
    const [loading, setLoading] = useState(true)

    const fetchStats = async () => {
        try {
            const response = await fetch('/api/reports/daily-stats')
            if (response.ok) {
                const data = await response.json()
                setStats(data.stats || [])
            }
        } catch (error) {
            console.error('Failed to fetch daily stats:', error)
        } finally {
            setLoading(false)
        }
    }



    useEffect(() => {
        fetchStats()
        // Refresh every 5 seconds
        const interval = setInterval(fetchStats, 5000)
        return () => clearInterval(interval)
    }, [])

    if (loading) return <div className="text-center py-4">Loading daily stats...</div>

    return (
        <div className="card overflow-hidden p-0 dark:bg-neutral-900 dark:border-neutral-800 mt-6">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">Daily Break Statistics (Today)</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">Real-time usage calculation based on break logs</p>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-700">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Employee</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-neutral-500 uppercase tracking-wider">Allowance</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-neutral-500 uppercase tracking-wider">Total Used</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-neutral-500 uppercase tracking-wider">Remaining (Calc)</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-neutral-500 uppercase tracking-wider">Exceeded By</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-800">
                        {stats.map((stat) => (
                            <tr key={stat.username} className={stat.isExceeded ? 'bg-red-50 dark:bg-red-900/10' : ''}>
                                <td className="px-6 py-4">
                                    <div>
                                        <div className="font-medium text-neutral-900 dark:text-neutral-100">{stat.fullName}</div>
                                        <div className="text-sm text-neutral-500 dark:text-neutral-400">@{stat.username}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center text-sm text-neutral-900 dark:text-neutral-100">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                                        {stat.allowance} min
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-center text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                    {stat.totalUsed} min
                                </td>
                                <td className="px-6 py-4 text-center text-sm">
                                    <span className={`font-mono font-bold ${stat.remainingCalculated === 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                        {stat.remainingCalculated} min
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-center text-sm">
                                    {stat.totalExceeded > 0 ? (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 animate-pulse">
                                            +{stat.totalExceeded} min
                                        </span>
                                    ) : (
                                        <span className="text-neutral-400">-</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
