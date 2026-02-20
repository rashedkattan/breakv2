'use client'

import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { DragDropContext, Draggable, DropResult } from 'react-beautiful-dnd'
import { StrictModeDroppable } from '../StrictModeDroppable'

interface BreakRequest {
    id: string
    employeeName: string
    username: string
    breakType: string
    requestedTime: string
    timestamp: string
    queuePosition: number
}

interface OnBreakEmployee {
    id: string
    employeeName: string
    username: string
    breakType: string
    startTime: string
    duration: number
    elapsed: number
}

interface CooldownEmployee {
    id: string
    employeeName: string
    username: string
    cooldownRemaining: number
    cooldownTotal: number
}

interface AllEmployeeStatus {
    username: string
    fullName: string
    status: 'available' | 'in-queue' | 'in-break' | 'cooldown' | 'timed-out'
    remainingTime: number
}

export default function BreakQueueTab() {
    const [activeQueue, setActiveQueue] = useState<BreakRequest[]>([])
    const [onBreak, setOnBreak] = useState<OnBreakEmployee[]>([])
    const [cooldown, setCooldown] = useState<CooldownEmployee[]>([])
    const [allEmployees, setAllEmployees] = useState<AllEmployeeStatus[]>([])
    const [loading, setLoading] = useState(true)
    const [isPerformingAction, setIsPerformingAction] = useState(false)
    const knownRequestsRef = useRef<Set<string>>(new Set())
    const isFirstLoadRef = useRef(true)

    // View state
    const [viewMode, setViewMode] = useState<'queue' | 'active' | 'cooldown' | 'all'>('queue')

    useEffect(() => {
        fetchQueueData()
        // Auto-refresh every 2 seconds for better responsiveness
        const interval = setInterval(fetchQueueData, 2000)
        return () => clearInterval(interval)
    }, [])

    const fetchQueueData = async () => {
        // Skip polling if we're in the middle of an action
        if (isPerformingAction) return

        try {
            // Fetch active queue
            const queueResponse = await fetch('/api/breaks/queue')
            if (queueResponse.ok) {
                const queueData = await queueResponse.json()
                const newQueue: BreakRequest[] = queueData.queue || []
                setActiveQueue(newQueue)
            }

            // Fetch on break employees
            const onBreakResponse = await fetch('/api/breaks/active')
            if (onBreakResponse.ok) {
                const onBreakData = await onBreakResponse.json()
                setOnBreak(onBreakData.employees || [])
            }

            // Fetch cooldown employees
            const cooldownResponse = await fetch('/api/breaks/cooldown')
            if (cooldownResponse.ok) {
                const cooldownData = await cooldownResponse.json()
                setCooldown(cooldownData.employees || [])
            }

            // Fetch all employees if view allows
            // We fetch this always so the counts in dropdown are correct? 
            // Or just fetch it to keep data fresh if user switches.
            const allResponse = await fetch('/api/employees/status')
            if (allResponse.ok) {
                const allData = await allResponse.json()
                setAllEmployees(allData.employees || [])
            }

            setLoading(false)
        } catch (error) {
            console.error('Failed to load queue data:', error)
            setLoading(false)
        }
    }

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination) return

        const items = Array.from(activeQueue)
        const [reorderedItem] = items.splice(result.source.index, 1)
        items.splice(result.destination.index, 0, reorderedItem)

        // Optimistic update
        const updatedItems = items.map((item, index) => ({
            ...item,
            queuePosition: index + 1
        }))
        setActiveQueue(updatedItems)

        try {
            const response = await fetch('/api/breaks/reorder', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderedIds: updatedItems.map(i => i.id) }),
            })

            if (!response.ok) {
                throw new Error('Failed to reorder')
            }
            toast.success('Queue reordered')
        } catch (error) {
            toast.error('Failed to save order')
            fetchQueueData() // Revert
        }
    }

    const handleApproveRequest = async (request: BreakRequest) => {
        setIsPerformingAction(true)
        try {
            const response = await fetch('/api/breaks/queue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'approve', requestId: request.id }),
            })
            if (!response.ok) throw new Error('Failed to approve')
            toast.success(`Approved break request for ${request.employeeName}`)
        } catch (error) {
            toast.error('Failed to approve request')
        } finally {
            setIsPerformingAction(false)
            await fetchQueueData()
        }
    }

    const handleRejectRequest = async (request: BreakRequest) => {
        if (!confirm(`Reject break request for ${request.employeeName}?`)) return
        setIsPerformingAction(true)
        try {
            const response = await fetch('/api/breaks/queue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reject', requestId: request.id }),
            })
            if (!response.ok) throw new Error('Failed to reject')
            toast.success(`Rejected break request for ${request.employeeName}`)
        } catch (error) {
            toast.error('Failed to reject request')
        } finally {
            setIsPerformingAction(false)
            await fetchQueueData()
        }
    }

    const handleEndBreakEarly = async (employee: OnBreakEmployee) => {
        if (!confirm(`End break early for ${employee.employeeName}?`)) return
        try {
            const response = await fetch('/api/breaks/active', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'end',
                    id: employee.id,
                    username: employee.username
                }),
            })
            if (!response.ok) throw new Error('Failed to end break')
            toast.success(`Ended break for ${employee.employeeName}`)
            fetchQueueData()
        } catch (error) {
            toast.error('Failed to end break')
        }
    }

    const handleTimeoutEmployee = async (employee: OnBreakEmployee) => {
        if (!confirm(`Mark ${employee.employeeName} as Timed Out?`)) return
        try {
            const response = await fetch('/api/breaks/active', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'timeout',
                    id: employee.id,
                    username: employee.username
                }),
            })
            if (!response.ok) throw new Error('Failed to timeout')
            toast.success(`Timed out ${employee.employeeName}`)
            fetchQueueData()
        } catch (error) {
            toast.error('Failed to timeout employee')
        }
    }

    const handleExtendBreak = async (employee: OnBreakEmployee) => {
        const minutes = prompt('Extend break by how many minutes?', '5')
        if (!minutes) return
        try {
            const response = await fetch('/api/breaks/active', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'extend',
                    id: employee.id,
                    minutes: parseInt(minutes)
                }),
            })
            if (!response.ok) throw new Error('Failed to extend')
            toast.success(`Extended break for ${employee.employeeName}`)
            fetchQueueData()
        } catch (error) {
            toast.error('Failed to extend break')
        }
    }

    const handleRemoveCooldown = async (employee: CooldownEmployee) => {
        if (!confirm(`Remove cooldown for ${employee.employeeName}?`)) return
        try {
            const response = await fetch('/api/breaks/cooldown', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'remove',
                    username: employee.username
                }),
            })
            if (!response.ok) throw new Error('Failed to remove cooldown')
            toast.success(`Removed cooldown for ${employee.employeeName}`)
            fetchQueueData()
        } catch (error) {
            toast.error('Failed to remove cooldown')
        }
    }

    const handleAdjustCooldown = async (employee: CooldownEmployee) => {
        const minutes = prompt('Set cooldown to how many minutes?', employee.cooldownRemaining.toString())
        if (!minutes) return
        try {
            const response = await fetch('/api/breaks/cooldown', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'adjust',
                    username: employee.username,
                    minutes: parseInt(minutes)
                }),
            })
            if (!response.ok) throw new Error('Failed to adjust cooldown')
            toast.success(`Adjusted cooldown for ${employee.employeeName} to ${minutes} minutes`)
            fetchQueueData()
        } catch (error) {
            toast.error('Failed to adjust cooldown')
        }
    }

    const formatTime = (minutes: number) => {
        return `${minutes}m`
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'available': return 'bg-green-100 text-green-800'
            case 'in-queue': return 'bg-yellow-100 text-yellow-800'
            case 'in-break': return 'bg-blue-100 text-blue-800' // Fixed
            case 'cooldown': return 'bg-orange-100 text-orange-800'
            case 'timed-out': return 'bg-red-100 text-red-800'
            default: return 'bg-neutral-100 text-neutral-800'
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
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Break Queue Management</h2>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Control center for break requests and employee status</p>
                </div>

                <div className="flex items-center gap-3">
                    <label htmlFor="view-select" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">View:</label>
                    <select
                        id="view-select"
                        value={viewMode}
                        onChange={(e) => setViewMode(e.target.value as any)}
                        className="input min-w-[200px] border-neutral-300 dark:border-neutral-700"
                    >
                        <option value="queue">Active Queue ({activeQueue.length})</option>
                        <option value="active">On Break ({onBreak.length})</option>
                        <option value="cooldown">Cooldown ({cooldown.length})</option>
                        <option value="all">All Employees ({allEmployees.length})</option>
                    </select>
                </div>
            </div>

            {/* Dynamic View Content */}
            <div className="min-h-[400px]">
                {/* Active Queue View */}
                {viewMode === 'queue' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg text-neutral-900 dark:text-neutral-50">Active Queue</h3>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">{activeQueue.length} pending</span>
                        </div>

                        <DragDropContext onDragEnd={onDragEnd}>
                            <StrictModeDroppable
                                droppableId="break-queue"
                                isDropDisabled={false}
                                isCombineEnabled={false}
                                ignoreContainerClipping={false}
                            >
                                {(provided) => (
                                    <div
                                        className="space-y-3"
                                        {...provided.droppableProps}
                                        ref={provided.innerRef}
                                    >
                                        {activeQueue.map((request, index) => (
                                            <Draggable key={request.id} draggableId={request.id} index={index}>
                                                {(provided) => (
                                                    <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        {...provided.dragHandleProps}
                                                        className="card bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
                                                        style={{ ...provided.draggableProps.style }}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-4">
                                                                <span className="cursor-grab text-neutral-400 dark:text-neutral-500 p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded">⋮⋮</span>
                                                                <div>
                                                                    <div className="font-medium text-neutral-900 dark:text-neutral-100">{request.employeeName}</div>
                                                                    <div className="text-xs text-neutral-500 dark:text-neutral-400">@{request.username}</div>
                                                                </div>
                                                                <span className="text-xs font-semibold bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-1 rounded">
                                                                    #{index + 1}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-6">
                                                                <div className="text-right">
                                                                    <div className="text-sm font-medium dark:text-neutral-200">{request.requestedTime} min</div>
                                                                    <div className="text-xs text-neutral-500">Requested: {request.timestamp}</div>
                                                                </div>

                                                                <div className="flex gap-2">
                                                                    <button
                                                                        onClick={() => handleApproveRequest(request)}
                                                                        className="bg-green-600 hover:bg-green-700 text-white text-sm py-2 px-4 rounded-lg transition-colors"
                                                                    >
                                                                        Approve
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleRejectRequest(request)}
                                                                        className="bg-red-600 hover:bg-red-700 text-white text-sm py-2 px-4 rounded-lg transition-colors"
                                                                    >
                                                                        Reject
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}

                                        {activeQueue.length === 0 && (
                                            <div className="card text-center py-12 border-dashed border-2 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
                                                <p className="text-neutral-500">No pending break requests</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </StrictModeDroppable>
                        </DragDropContext>
                    </div>
                )}

                {/* On Break View */}
                {viewMode === 'active' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg text-neutral-900 dark:text-neutral-50">On Break</h3>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">{onBreak.length} active</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {onBreak.map((employee) => (
                                <div key={employee.id} className="card bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <div className="font-medium text-neutral-900 dark:text-neutral-100 text-lg">{employee.employeeName}</div>
                                            <div className="text-sm text-neutral-500 dark:text-neutral-400">@{employee.username}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{employee.breakType}</div>
                                            <div className="text-sm text-neutral-500">{employee.elapsed} / {employee.duration} min</div>
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full h-3 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden mb-4">
                                        <div
                                            className={`h-full transition-all duration-300 ${employee.elapsed > employee.duration ? 'bg-red-500 animate-pulse' : 'bg-yellow-500'
                                                }`}
                                            style={{ width: `${Math.min((employee.elapsed / employee.duration) * 100, 100)}%` }}
                                        ></div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            onClick={() => handleEndBreakEarly(employee)}
                                            className="bg-orange-600 hover:bg-orange-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                                        >
                                            End Early
                                        </button>
                                        <button
                                            onClick={() => handleExtendBreak(employee)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                                        >
                                            Extend
                                        </button>
                                        <button
                                            onClick={() => handleTimeoutEmployee(employee)}
                                            className="bg-red-600 hover:bg-red-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                                        >
                                            Time Out
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {onBreak.length === 0 && (
                            <div className="card text-center py-12 border-dashed border-2 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
                                <p className="text-neutral-500">No employees currently on break</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Cooldown View */}
                {viewMode === 'cooldown' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg text-neutral-900 dark:text-neutral-50">Cooldown</h3>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">{cooldown.length} waiting</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {cooldown.map((employee) => (
                                <div key={employee.id} className="card bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <div className="font-medium text-neutral-900 dark:text-neutral-100 text-lg">{employee.employeeName}</div>
                                            <div className="text-sm text-neutral-500 dark:text-neutral-400">@{employee.username}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm font-medium text-blue-700 dark:text-blue-300">
                                                {formatTime(employee.cooldownRemaining)} remaining
                                            </div>
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full h-3 bg-blue-200 dark:bg-blue-800 rounded-full overflow-hidden mb-4">
                                        <div
                                            className="h-full bg-blue-600 transition-all duration-300"
                                            style={{
                                                width: `${((employee.cooldownTotal - employee.cooldownRemaining) / employee.cooldownTotal) * 100}%`,
                                            }}
                                        ></div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => handleRemoveCooldown(employee)}
                                            className="bg-green-600 hover:bg-green-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                                        >
                                            Remove
                                        </button>
                                        <button
                                            onClick={() => handleAdjustCooldown(employee)}
                                            className="bg-neutral-600 hover:bg-neutral-700 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                                        >
                                            Adjust
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {cooldown.length === 0 && (
                            <div className="card text-center py-12 border-dashed border-2 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
                                <p className="text-neutral-500">No employees in cooldown</p>
                            </div>
                        )}
                    </div>
                )}

                {/* All Employees View */}
                {viewMode === 'all' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg text-neutral-900 dark:text-neutral-50">All Employees</h3>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">{allEmployees.length} total</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {allEmployees.map((employee) => (
                                <div key={employee.username} className="card bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <div className="font-medium text-neutral-900 dark:text-neutral-100">{employee.fullName}</div>
                                            <div className="text-sm text-neutral-500 dark:text-neutral-400">@{employee.username}</div>
                                        </div>
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(employee.status)}`}>
                                            {employee.status.toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="text-sm text-neutral-600 dark:text-neutral-400">
                                        Allowance: {employee.remainingTime} min
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Info Banner */}
            <div className="card bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50">
                <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm text-blue-800 dark:text-blue-200">
                        <strong>Real-time updates:</strong> Queue updates automatically every 5 seconds.
                        Drag-and-drop reordering available in list view.
                    </div>
                </div>
            </div>
        </div>
    )
}
