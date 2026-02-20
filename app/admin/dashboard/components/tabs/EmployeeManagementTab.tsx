'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

interface Employee {
    username: string
    fullName: string
    role: 'admin' | 'employee'
    remainingTime: number
    quickBreaksUsed: number
    regularBreaksUsed: number
    status: 'available' | 'in-break' | 'cooldown' | 'timed-out'
    lastBreakEnd: string | null
    backgroundUrl: string | null
}

export default function EmployeeManagementTab() {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)
    const [showAddModal, setShowAddModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
    const [newEmployeeName, setNewEmployeeName] = useState('')
    const [searchTerm, setSearchTerm] = useState('')

    useEffect(() => {
        fetchEmployees()
    }, [])

    const fetchEmployees = async () => {
        try {
            const response = await fetch('/api/employees')
            const data = await response.json()
            if (response.ok) {
                setEmployees(data.employees || [])
            }
        } catch (error) {
            toast.error('Failed to load employees')
        } finally {
            setLoading(false)
        }
    }

    const handleAddEmployee = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const response = await fetch('/api/employees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fullName: newEmployeeName,
                    password: 'temp123', // Default password
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                toast.error(data.error || 'Failed to add employee')
                return
            }

            toast.success(`Employee added: ${data.username}`)
            setNewEmployeeName('')
            setShowAddModal(false)
            fetchEmployees()
        } catch (error) {
            toast.error('Failed to add employee')
        }
    }

    const handleDeleteEmployee = async (username: string) => {
        if (!confirm(`Delete employee ${username}?`)) return

        try {
            const response = await fetch('/api/employees', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username }),
            })

            if (!response.ok) {
                toast.error('Failed to delete employee')
                return
            }

            toast.success('Employee deleted')
            fetchEmployees()
        } catch (error) {
            toast.error('Failed to delete employee')
        }
    }

    const getStatusBadge = (status: Employee['status']) => {
        const badges = {
            'available': 'bg-green-100 text-green-800',
            'in-break': 'bg-yellow-100 text-yellow-800',
            'cooldown': 'bg-blue-100 text-blue-800',
            'timed-out': 'bg-red-100 text-red-800',
        }
        return badges[status] || badges['available']
    }

    const filteredEmployees = employees.filter(emp =>
        emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.username.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header and Actions */}
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Employee Management</h2>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{employees.length} total employees</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Employee
                </button>
            </div>

            {/* Search Bar */}
            <div className="card">
                <input
                    type="text"
                    placeholder="Search employees by name or username..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input w-full"
                />
            </div>

            {/* Employee Table */}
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
                                Break Time
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Total Breaks
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Quick Breaks
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Last Activity
                            </th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-700">
                        {filteredEmployees.map((employee) => (
                            <tr key={employee.username} className="hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div>
                                        <div className="font-medium text-neutral-900 dark:text-neutral-100">{employee.fullName}</div>
                                        <div className="text-sm text-neutral-500 dark:text-neutral-400">@{employee.username}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(employee.status)}`}>
                                        {employee.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                                    {employee.remainingTime} min
                                </td>
                                <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                                    {(employee.quickBreaksUsed || 0) + (employee.regularBreaksUsed || 0)}
                                </td>
                                <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                                    {employee.quickBreaksUsed}
                                </td>
                                <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                                    {employee.lastBreakEnd || 'N/A'}
                                </td>
                                <td className="px-6 py-4 text-right text-sm font-medium space-x-2">
                                    <button
                                        onClick={() => {
                                            setSelectedEmployee(employee)
                                            setShowEditModal(true)
                                        }}
                                        className="text-primary-600 hover:text-primary-900"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDeleteEmployee(employee.username)}
                                        className="text-red-600 hover:text-red-900"
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {filteredEmployees.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-neutral-500 dark:text-neutral-400">
                            {searchTerm ? 'No employees match your search' : 'No employees yet. Add your first employee!'}
                        </p>
                    </div>
                )}
            </div>

            {/* Add Employee Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-semibold mb-4 dark:text-neutral-50">Add New Employee</h3>
                        <form onSubmit={handleAddEmployee} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    value={newEmployeeName}
                                    onChange={(e) => setNewEmployeeName(e.target.value)}
                                    className="input w-full"
                                    placeholder="John Doe"
                                    required
                                />
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                                    Username will be auto-generated from name
                                </p>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="btn-outline flex-1"
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary flex-1">
                                    Add Employee
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Employee Modal */}
            {showEditModal && selectedEmployee && (
                <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-semibold mb-4 dark:text-neutral-50">Edit Employee</h3>
                        <form
                            onSubmit={async (e) => {
                                e.preventDefault();
                                const form = e.target as HTMLFormElement;
                                const fullName = (form.elements.namedItem('fullName') as HTMLInputElement).value;
                                const remainingTime = parseInt((form.elements.namedItem('remainingTime') as HTMLInputElement).value, 10);
                                const status = (form.elements.namedItem('status') as HTMLSelectElement).value;
                                try {
                                    const response = await fetch('/api/employees', {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            username: selectedEmployee.username,
                                            updates: { fullName, remainingTime, status },
                                        }),
                                    });
                                    const data = await response.json();
                                    if (!response.ok) {
                                        if (response.status === 401) {
                                            toast.error('Session expired. Please log in again.');
                                            window.location.href = '/login';
                                            return;
                                        }
                                        toast.error(data.error || 'Failed to update employee');
                                        return;
                                    }
                                    toast.success('Employee updated');
                                    setShowEditModal(false);
                                    setSelectedEmployee(null);
                                    fetchEmployees();
                                } catch (error) {
                                    toast.error('Failed to update employee');
                                }
                            }}
                            className="space-y-4"
                        >
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Full Name
                                </label>
                                <input
                                    name="fullName"
                                    type="text"
                                    defaultValue={selectedEmployee.fullName}
                                    className="input w-full"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Remaining Break Time (minutes)
                                </label>
                                <input
                                    name="remainingTime"
                                    type="number"
                                    defaultValue={selectedEmployee.remainingTime}
                                    className="input w-full"
                                    required
                                    min="0"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Status
                                </label>
                                <select
                                    name="status"
                                    defaultValue={selectedEmployee.status}
                                    className="input w-full"
                                >
                                    <option value="available">Available</option>
                                    <option value="in-break">In Break</option>
                                    <option value="cooldown">Cooldown</option>
                                    <option value="timed-out">Timed Out</option>
                                </select>
                            </div>

                            <div className="flex gap-3 mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-700">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="btn-outline flex-1"
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary flex-1">
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
