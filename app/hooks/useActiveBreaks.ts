import { useState, useEffect, useRef } from 'react'

export interface ActiveBreak {
    id: string
    employeeName: string
    username: string
    breakType: string
    startTime: string
    duration: number
    elapsed: number
    startedAtRaw?: string // We might need raw ISO string if available from API
}

export function useActiveBreaks() {
    const [activeBreaks, setActiveBreaks] = useState<ActiveBreak[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchBreaks = async () => {
            try {
                const response = await fetch('/api/breaks/active')
                if (response.ok) {
                    const data = await response.json()
                    // Map API response to match our interface if needed
                    setActiveBreaks(data.employees || [])
                }
            } catch (error) {
                console.error('Failed to fetch active breaks:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchBreaks()
        const interval = setInterval(fetchBreaks, 5000) // Poll every 5 seconds
        return () => clearInterval(interval)
    }, [])

    return { activeBreaks, loading }
}
