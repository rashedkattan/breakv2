'use client'

import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'

interface QuickBreakRequest {
    id: string
    employeeName: string
    username: string
    breakDuration: number // 2, 5, or 10 minutes
    requestedAt: string
}

export default function QuickBreaksTab() {
    const [quickBreaks, setQuickBreaks] = useState<QuickBreakRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [usageStats, setUsageStats] = useState<Record<string, number>>({})
    const { playNotification } = useSoundNotification()
    const knownRequestsRef = useRef<Set<string>>(new Set())
    const isFirstLoadRef = useRef(true)

    useEffect(() => {
        fetchQuickBreaks()
        // Auto-refresh every 5 seconds
        const interval = setInterval(fetchQuickBreaks, 5000)
        return () => clearInterval(interval)
    }, [])

    const fetchQuickBreaks = async () => {
        try {
            const response = await fetch('/api/breaks/quick')
            if (response.ok) {
                const data = await response.json()
                const newRequests: QuickBreakRequest[] = data.requests || []

                // Check for new requests
                const currentIds = new Set(newRequests.map(r => r.id))

                if (!isFirstLoadRef.current) {
                    const hasNewRequests = newRequests.some(req => !knownRequestsRef.current.has(req.id))
                    if (hasNewRequests) {
                        playNotification()
                        toast.success('New quick break request!')
                    }
                }

                // Update known requests
                knownRequestsRef.current = currentIds
                isFirstLoadRef.current = false

                setQuickBreaks(newRequests)
                setUsageStats(data.usageStats || {})
            }
            setLoading(false)
        } catch (error) {
            console.error('Failed to load quick breaks:', error)
            setLoading(false)
        }
    }

    const handleApprove = async (request: QuickBreakRequest) => {
        try {
            const response = await fetch('/api/breaks/quick/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId: request.id }),
            })

            if (response.ok) {
                toast.success(`Approved ${request.breakDuration}min quick break for ${request.employeeName}`)
                fetchQuickBreaks()
            } else {
                toast.error('Failed to approve quick break')
            }
        } catch (error) {
            toast.error('Failed to approve quick break')
        }
    }

    const handleReject = async (request: QuickBreakRequest) => {
        try {
            const response = await fetch('/api/breaks/quick/reject', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId: request.id }),
            })

            if (response.ok) {
                toast.success(`Rejected quick break for ${request.employeeName}`)
                fetchQuickBreaks()
            } else {
                toast.error('Failed to reject quick break')
            }
        } catch (error) {
            toast.error('Failed to reject quick break')
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900">Quick Break Requests</h2>
                <p className="text-sm text-neutral-600 mt-1">
                    Fast-track approvals for short breaks (2, 5, 10 minutes)
                </p>
            </div>

            {/* Info Banner */}
            <div className="card bg-green-50 border border-green-200">
                <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <div className="text-sm text-green-800">
                        <strong>Quick breaks do not affect the main queue.</strong> These are separate, fast-approval requests that don't impact regular break scheduling.
                    </div>
                </div>
            </div>

            {/* Quick Break Requests */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {quickBreaks.map((request) => (
                    <div key={request.id} className="card border-l-4 border-l-green-500">
                        <div className="flex items-start justify-between mb-3">
                            <div>
                                <div className="font-medium text-neutral-900">{request.employeeName}</div>
                                <div className="text-xs text-neutral-500">@{request.username}</div>
                            </div>
                            <span className="text-lg font-bold text-green-600">{request.breakDuration}m</span>
                        </div>

                        <div className="mb-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-neutral-600">Requested:</span>
                                <span className="font-medium text-xs">{request.requestedAt}</span>
                            </div>
                            {usageStats[request.username] !== undefined && (
                                <div className="flex justify-between text-sm mt-1">
                                    <span className="text-neutral-600">Used today:</span>
                                    <span className="font-medium">{usageStats[request.username]} times</span>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={() => handleApprove(request)}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                            >
                                ✓ Approve
                            </button>
                            <button
                                onClick={() => handleReject(request)}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                            >
                                ✗ Reject
                            </button>
                        </div>
                    </div>
                ))}

                {quickBreaks.length === 0 && (
                    <div className="col-span-full">
                        <div className="card text-center py-12">
                            <svg className="w-12 h-12 text-neutral-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <p className="text-neutral-500">No quick break requests pending</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
