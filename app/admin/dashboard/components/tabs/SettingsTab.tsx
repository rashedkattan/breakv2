'use client'

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'

export default function SettingsTab() {
    const { theme, setTheme, resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const [maintenanceMode, setMaintenanceMode] = useState(false)
    const [quickBreaksEnabled, setQuickBreaksEnabled] = useState(true)
    const [globalCooldown, setGlobalCooldown] = useState(30)
    const [maxConcurrentBreaks, setMaxConcurrentBreaks] = useState(3)
    const [soundsEnabled, setSoundsEnabled] = useState(true)

    // Avoid hydration mismatch
    useEffect(() => {
        setMounted(true)
        fetchSettings()
    }, [])

    const fetchSettings = async () => {
        try {
            const response = await fetch('/api/settings')
            if (response.ok) {
                const contentType = response.headers.get('content-type')
                if (contentType && contentType.includes('application/json')) {
                    const data = await response.json()
                    setMaintenanceMode(data.maintenanceMode)
                    setQuickBreaksEnabled(data.quickBreaksEnabled)
                    setGlobalCooldown(data.globalCooldown)
                    setSoundsEnabled(data.playSounds)
                }
            }
        } catch (error) {
            toast.error('Failed to load settings')
        }
    }

    const handleDailyReset = async () => {
        const password = prompt('Enter admin password to confirm daily reset:')
        if (!password) return

        const confirmReset = confirm('Are you sure you want to reset all break data? This will clear all queues and reset all employee times.')
        if (!confirmReset) return

        try {
            const response = await fetch('/api/admin/reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            })

            if (response.ok) {
                toast.success('Daily reset successful')
            } else {
                const data = await response.json()
                toast.error(data.error || 'Failed to reset system data')
            }
        } catch (error) {
            toast.error('An error occurred during reset')
        }
    }

    const handleSaveSettings = async () => {
        try {
            const response = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    maintenanceMode,
                    quickBreaksEnabled,
                    playSounds: soundsEnabled,
                    globalCooldown
                })
            })

            if (response.ok) {
                toast.success('Settings saved successfully')
            } else {
                toast.error('Failed to save settings')
            }
        } catch (error) {
            toast.error('An error occurred while saving')
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Settings & Controls</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Configure system behavior and preferences</p>
            </div>

            {/* Appearance */}
            <div className="card">
                <h3 className="font-semibold mb-4 text-lg dark:text-neutral-50">Appearance</h3>
                <div className="flex justify-between items-center">
                    <div>
                        <div className="font-medium dark:text-neutral-200">System Theme</div>
                        <div className="text-sm text-neutral-600 dark:text-neutral-400">Switch between light and dark mode</div>
                    </div>
                    <div className="flex items-center space-x-2 bg-neutral-100 dark:bg-neutral-700 p-1 rounded-lg">
                        <button
                            onClick={() => setTheme('light')}
                            className={`p-2 rounded-md transition-all ${mounted && resolvedTheme === 'light'
                                ? 'bg-white shadow-sm text-primary-600'
                                : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400'
                                }`}
                        >
                            <Sun size={20} />
                        </button>
                        <button
                            onClick={() => setTheme('dark')}
                            className={`p-2 rounded-md transition-all ${mounted && resolvedTheme === 'dark'
                                ? 'bg-neutral-800 shadow-sm text-primary-400'
                                : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400'
                                }`}
                        >
                            <Moon size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {/* System Controls */}
            <div className="card">
                <h3 className="font-semibold mb-4 text-lg dark:text-neutral-50">System Controls</h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <div>
                            <div className="font-medium dark:text-neutral-200">Daily Reset</div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">Reset all employee break times</div>
                        </div>
                        <button onClick={handleDailyReset} className="btn-danger">
                            Reset Now
                        </button>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t dark:border-neutral-700">
                        <div>
                            <div className="font-medium dark:text-neutral-200">Maintenance Mode</div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">Disable break requests temporarily</div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={maintenanceMode}
                                onChange={(e) => setMaintenanceMode(e.target.checked)}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-neutral-200 dark:bg-neutral-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                    </div>
                </div>
            </div>

            {/* Feature Toggles */}
            <div className="card">
                <h3 className="font-semibold mb-4 text-lg dark:text-neutral-50">Feature Toggles</h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <div>
                            <div className="font-medium dark:text-neutral-200">Enable Quick Breaks</div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">Allow 2/5/10 minute quick breaks</div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={quickBreaksEnabled}
                                onChange={(e) => setQuickBreaksEnabled(e.target.checked)}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-neutral-200 dark:bg-neutral-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t dark:border-neutral-700">
                        <div>
                            <div className="font-medium dark:text-neutral-200">System Sounds</div>
                            <div className="text-sm text-neutral-600 dark:text-neutral-400">Play notification sounds</div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={soundsEnabled}
                                onChange={(e) => setSoundsEnabled(e.target.checked)}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-neutral-200 dark:bg-neutral-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                    </div>
                </div>
            </div>

            {/* Advanced Options */}
            <div className="card">
                <h3 className="font-semibold mb-4 text-lg dark:text-neutral-50">Advanced Options</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            Global Cooldown Duration (minutes)
                        </label>
                        <input
                            type="number"
                            value={globalCooldown}
                            onChange={(e) => setGlobalCooldown(parseInt(e.target.value))}
                            min="0"
                            max="120"
                            className="input w-full md:w-48"
                        />
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
                <button onClick={handleSaveSettings} className="btn-primary px-8">
                    Save All Settings
                </button>
            </div>
        </div>
    )
}
