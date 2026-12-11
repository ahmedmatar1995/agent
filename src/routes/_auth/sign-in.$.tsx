import { SignIn } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'

import { authAppearance } from '#/lib/clerk-appearance'

export const Route = createFileRoute('/_auth/sign-in/$')({
  component: Page,
})

function Page() {
  return (
    <div className="flex w-full items-center justify-center px-4 py-10">
      <SignIn appearance={authAppearance} />
    </div>
  )
}
