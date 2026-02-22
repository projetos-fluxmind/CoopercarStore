'use client';
import React from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import AuthGuard from './AuthGuard';

interface LayoutWrapperProps {
    children: React.ReactNode;
    type: 'loja' | 'gestor';
    allowedProfiles?: string[];
}

export default function LayoutWrapper({ children, type, allowedProfiles }: LayoutWrapperProps) {
    return (
        <AuthGuard allowedProfiles={allowedProfiles}>
            <div className="layout">
                <Sidebar type={type} />
                <div className="main-content">
                    <Topbar type={type} />
                    <main className="page-content">
                        {children}
                    </main>
                </div>
            </div>
        </AuthGuard>
    );
}
