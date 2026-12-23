'use client'

import { useParams } from 'next/navigation'

import { cn } from '@/lib/utils'

import { Logo } from './logo'
import { SemesterTool } from './semester-tool'
import { ModeToggle } from './theme-toggle'
import { NotificationBell } from './notifications/notification-bell'
import { UserMenu } from './user-menu'

export function Header() {
  const { curriculumSlug } = useParams()

  return (
    <header className="flex w-full items-start justify-between">
      <div>
        {/* Na grade, o semestre e a conta tomam o lugar do nome no celular */}
        {curriculumSlug && <Logo className="h-12 w-auto sm:hidden" iconOnly />}
        <Logo
          className={cn(
            'h-12 w-auto sm:h-14',
            curriculumSlug && 'max-sm:hidden',
          )}
        />
      </div>
      <div className="flex items-center gap-0.5">
        <SemesterTool />

        <ModeToggle />
        <NotificationBell className="mx-1" />
        <UserMenu />
      </div>
    </header>
  )
}
