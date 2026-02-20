import { NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export async function GET() {
    try {
        const settings = await sheetsClient.getSettings()
        return NextResponse.json(settings)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.json();
        if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
            return NextResponse.json({ error: 'Settings object is required and cannot be empty.' }, { status: 400 });
        }

        // Validate allowed fields
        const allowedFields = ['maintenanceMode', 'quickBreaksEnabled', 'playSounds', 'globalCooldown'];
        const invalidFields = Object.keys(body).filter(f => !allowedFields.includes(f));
        if (invalidFields.length > 0) {
            return NextResponse.json({ error: `Invalid settings fields: ${invalidFields.join(', ')}` }, { status: 400 });
        }

        await sheetsClient.updateSettings(body);
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: `Failed to update settings: ${error instanceof Error ? error.message : String(error)}` }, { status: 500 });
    }
}
