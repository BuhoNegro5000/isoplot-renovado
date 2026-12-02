'use client'
import {useEffect} from 'react'
import {runBrowserAnalysis,cancelBrowserAnalysis} from '@/lib/browser-engine'
export default function BrowserEngineBridge(){useEffect(()=>{if(!window.isoplotEngine)window.isoplotEngine={run:runBrowserAnalysis,cancel:cancelBrowserAnalysis}},[]);return null}
