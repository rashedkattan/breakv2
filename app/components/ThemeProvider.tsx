'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { type ThemeProviderProps } from 'next-themes';
import { usePathname } from 'next/navigation';

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
    const pathname = usePathname();

    // Determine storage key based on path
    const storageKey = pathname?.startsWith('/admin')
        ? 'admin-theme'
        : pathname?.startsWith('/employee')
            ? 'employee-theme'
            : 'theme';

    return (
        <NextThemesProvider
            {...props}
            storageKey={storageKey}
        >
            {children}
        </NextThemesProvider>
    );
}
