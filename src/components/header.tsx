'use client'

import { Logo } from './logo'
import { SemesterTool } from './semester-tool'
import { ModeToggle } from './theme-toggle'

export function Header() {
  return (
    <header className="flex w-full items-start justify-between">
      <div>
        <Logo className="h-12 w-auto sm:h-14" />
      </div>
      <div className="flex items-center gap-0.5">
        <SemesterTool />

        <ModeToggle />
      </div>
    </header>
  )
}
