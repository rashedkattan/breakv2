'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface Stats {
    totalBreaksToday: number
    avgWaitTime: string
    quickBreaksToday: number
    totalBreakTimeToday: string
}

interface DailyUsage {
    date: string
    regular: number
    quick: number
}

interface PeakHour {
    hour: string
    count: number
}

interface AnalyticsData {
    stats: Stats
    dailyUsage: DailyUsage[]
    peakHours: PeakHour[]
}

export default function ReportsTab() {
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [exportingCSV, setExportingCSV] = useState(false)

    const fetchAnalytics = async () => {
        try {
            const response = await fetch('/api/analytics/stats')
            if (response.ok) {
                const data = await response.json()
                setAnalytics(data)
            }
        } catch (error) {
            console.error('Failed to fetch analytics:', error)
        } finally {
            setLoading(false)
        }
    }

    const [employees, setEmployees] = useState<{ username: string, fullName: string }[]>([])
    const [dateRange, setDateRange] = useState('today')
    const [customStartDate, setCustomStartDate] = useState('')
    const [customEndDate, setCustomEndDate] = useState('')
    const [selectedEmployee, setSelectedEmployee] = useState('all')
    const [employeeSearch, setEmployeeSearch] = useState('')
    const [showSuggestions, setShowSuggestions] = useState(false)

    const fetchEmployees = async () => {
        try {
            const response = await fetch('/api/employees')
            if (response.ok) {
                const data = await response.json()
                setEmployees(data.employees || [])
            }
        } catch (error) {
            console.error('Failed to fetch employees')
        }
    }

    const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
        setExportingCSV(true)
        try {
            const params = new URLSearchParams()
            const today = new Date().toISOString().split('T')[0]

            if (dateRange === 'today') {
                params.append('startDate', today)
                params.append('endDate', today)
            } else if (dateRange === 'week') {
                const lastWeek = new Date()
                lastWeek.setDate(lastWeek.getDate() - 7)
                params.append('startDate', lastWeek.toISOString().split('T')[0])
                params.append('endDate', today)
            } else if (dateRange === 'custom' && customStartDate && customEndDate) {
                params.append('startDate', customStartDate)
                params.append('endDate', customEndDate)
            }

            if (selectedEmployee !== 'all') {
                params.append('username', selectedEmployee)
            }

            const response = await fetch(`/api/analytics/export-data?${params.toString()}`)
            if (!response.ok) throw new Error('Failed to fetch data')

            const data = await response.json()
            const filename = `break-report-${new Date().toISOString().split('T')[0]}`

            if (format === 'csv' || format === 'excel') {
                const XLSX = await import('xlsx')
                const worksheet = XLSX.utils.json_to_sheet(data.map((item: any) => ({
                    'Date': new Date(item.endedAt).toLocaleDateString(),
                    'Employee Name': item.fullName,
                    'Username': item.username,
                    'Break Time (min)': item.breakMinutes,
                    'Start Time': new Date(item.startedAt).toLocaleTimeString(),
                    'End Time': new Date(item.endedAt).toLocaleTimeString(),
                    'Actual Duration (min)': item.actualDuration || 0,
                    'Exceeded': item.exceeded ? 'Yes' : 'No',
                    'Overtime (min)': item.overtimeMinutes || 0,
                    'Status': item.endedEarly ? 'Ended Early' : 'Completed'
                })))

                const workbook = XLSX.utils.book_new()
                XLSX.utils.book_append_sheet(workbook, worksheet, 'Breaks')

                if (format === 'csv') {
                    XLSX.writeFile(workbook, `${filename}.csv`)
                } else {
                    XLSX.writeFile(workbook, `${filename}.xlsx`)
                }
            } else if (format === 'pdf') {
                const jsPDF = (await import('jspdf')).default
                const autoTable = (await import('jspdf-autotable')).default

                const doc = new jsPDF()

                doc.setFontSize(18)
                doc.text('Employee Break Report', 14, 22)
                doc.setFontSize(11)
                doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30)

                const tableData = data.map((item: any) => [
                    item.fullName,
                    item.breakMinutes,
                    new Date(item.startedAt).toLocaleTimeString(),
                    item.actualDuration || 0,
                    item.exceeded ? 'Yes' : 'No',
                    item.overtimeMinutes || 0
                ])

                autoTable(doc, {
                    startY: 40,
                    head: [['Employee', 'Allowed', 'Start', 'Actual', 'Exceeded', 'Overtime']],
                    body: tableData,
                    theme: 'grid',
                    headStyles: { fillColor: [66, 66, 66] },
                })

                doc.save(`${filename}.pdf`)
            }
        } catch (error) {
            console.error('Export failed:', error)
            alert('Failed to export data')
        } finally {
            setExportingCSV(false)
        }
    }

    useEffect(() => {
        fetchAnalytics()
        fetchEmployees()
        // Refresh analytics every 30 seconds
        const interval = setInterval(fetchAnalytics, 30000)
        return () => clearInterval(interval)
    }, [])

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Reports & Analytics</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">View break usage statistics and trends</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4">
                <div className="card text-center">
                    <div className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                        {analytics?.stats.totalBreaksToday || 0}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Total Breaks Today</div>
                </div>
                <div className="card text-center">
                    <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                        {analytics?.stats.avgWaitTime || '0min'}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Avg Wait Time</div>
                </div>
                <div className="card text-center">
                    <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                        {analytics?.stats.quickBreaksToday || 0}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Quick Breaks</div>
                </div>
                <div className="card text-center">
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                        {analytics?.stats.totalBreakTimeToday || '0min'}
                    </div>
                    <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Total Break Time</div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-2 gap-6">
                {/* Daily Break Usage */}
                <div className="card">
                    <h3 className="font-semibold mb-4 dark:text-neutral-50">Daily Break Usage (Last 7 Days)</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={analytics?.dailyUsage || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="regular" fill="#3B82F6" name="Regular Breaks" />
                            <Bar dataKey="quick" fill="#F59E0B" name="Quick Breaks" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Peak Hours */}
                <div className="card">
                    <h3 className="font-semibold mb-4 dark:text-neutral-50">Peak Hours</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={analytics?.peakHours || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                            <XAxis
                                dataKey="hour"
                                tick={{ fontSize: 10 }}
                                interval={2}
                            />
                            <YAxis />
                            <Tooltip />
                            <Line
                                type="monotone"
                                dataKey="count"
                                stroke="#10B981"
                                strokeWidth={2}
                                name="Break Requests"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Export */}
            <div className="card">
                <h3 className="font-semibold mb-4 dark:text-neutral-50">Export Data</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    {/* Date Range Selector */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Date Range</label>
                        <select
                            className="input w-full"
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                        >
                            <option value="today">Today</option>
                            <option value="week">Last 7 Days</option>
                            <option value="custom">Custom Range</option>
                        </select>
                    </div>

                    {/* Custom Date Inputs */}
                    {dateRange === 'custom' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Start Date</label>
                                <input
                                    type="date"
                                    className="input w-full"
                                    value={customStartDate}
                                    onChange={(e) => setCustomStartDate(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">End Date</label>
                                <input
                                    type="date"
                                    className="input w-full"
                                    value={customEndDate}
                                    onChange={(e) => setCustomEndDate(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    {/* Employee Search Filter */}
                    <div className="relative">
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Filter by Employee</label>
                        <div className="relative">
                            <input
                                type="text"
                                className="input w-full pr-10"
                                placeholder="Search employee name..."
                                value={employeeSearch}
                                onChange={(e) => {
                                    setEmployeeSearch(e.target.value)
                                    setShowSuggestions(true)
                                    if (!e.target.value) setSelectedEmployee('all')
                                }}
                                onFocus={() => setShowSuggestions(true)}
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-neutral-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                        </div>

                        {showSuggestions && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setShowSuggestions(false)}
                                />
                                <div className="absolute z-20 mt-1 w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl max-h-60 overflow-auto py-1">
                                    <button
                                        className={`w-full text-left px-4 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 ${selectedEmployee === 'all' ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-medium' : 'text-neutral-700 dark:text-neutral-200'}`}
                                        onClick={() => {
                                            setSelectedEmployee('all')
                                            setEmployeeSearch('')
                                            setShowSuggestions(false)
                                        }}
                                    >
                                        All Employees
                                    </button>
                                    {employees
                                        .filter(emp =>
                                            emp.fullName.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                                            emp.username.toLowerCase().includes(employeeSearch.toLowerCase())
                                        )
                                        .map(emp => (
                                            <button
                                                key={emp.username}
                                                className={`w-full text-left px-4 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 ${selectedEmployee === emp.username ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-medium' : 'text-neutral-700 dark:text-neutral-200'}`}
                                                onClick={() => {
                                                    setSelectedEmployee(emp.username)
                                                    setEmployeeSearch(emp.fullName)
                                                    setShowSuggestions(false)
                                                }}
                                            >
                                                <div className="font-medium">{emp.fullName}</div>
                                                <div className="text-xs text-neutral-500 dark:text-neutral-400">@{emp.username}</div>
                                            </button>
                                        ))
                                    }
                                    {employees.filter(emp =>
                                        emp.fullName.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                                        emp.username.toLowerCase().includes(employeeSearch.toLowerCase())
                                    ).length === 0 && employeeSearch !== '' && (
                                            <div className="px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400 text-center">
                                                No employees found
                                            </div>
                                        )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="flex gap-3">
                    <button className="btn-outline flex items-center gap-2" onClick={() => handleExport('csv')} disabled={exportingCSV}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        CSV
                    </button>
                    <button className="btn-outline flex items-center gap-2" onClick={() => handleExport('excel')} disabled={exportingCSV}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        Excel
                    </button>
                    <button className="btn-outline flex items-center gap-2" onClick={() => handleExport('pdf')} disabled={exportingCSV}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        PDF
                    </button>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3">
                    Export comprehensive break history including actual duration and overtime analysis.
                </p>
            </div>
        </div>
    )
}
