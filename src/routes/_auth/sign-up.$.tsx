import { SignUp } from '@clerk/tanstack-react-start'
import { createFileRoute } from '@tanstack/react-router'

import { authAppearance } from '#/lib/clerk-appearance'

export const Route = createFileRoute('/_auth/sign-up/$')({
  component: Page,
})

function Page() {
  return (
    <div className="flex w-full items-center justify-center px-4 py-10">
      <SignUp appearance={authAppearance} />
    </div>
  )
}
