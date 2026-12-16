import type { ComponentProps } from 'react'

import { Link } from '#/i18n/navigation.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'

type ActionLinkProps = { href: ComponentProps<typeof Link>['href']; className?: string; children: string }

export function ActionLink({ href, className, children }: ActionLinkProps) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-12 items-center gap-3 self-start bg-ink px-6 text-lg text-paper transition-colors duration-200 hover:bg-rubric focus-visible:bg-rubric${className ? ` ${className}` : ''}`}
    >
      {children}
      <ArrowIcon className="size-5 transition-transform duration-300 ease-out-expo group-hover:translate-x-1" />
    </Link>
  )
}
