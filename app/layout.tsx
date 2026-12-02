import type { Metadata } from 'next'
import './globals.css'
import StorageStatus from '@/components/StorageStatus'
import BrowserEngineBridge from '@/components/BrowserEngineBridge'


export const metadata: Metadata = {
  title: 'Isoplot Modernizado',
  description: 'Herramienta web moderna para análisis e interpretación de datos de isótopos radiogénicos en geocronología',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground">
        <StorageStatus/>
        <BrowserEngineBridge/>
        {children}
      </body>
    </html>
  )
}
