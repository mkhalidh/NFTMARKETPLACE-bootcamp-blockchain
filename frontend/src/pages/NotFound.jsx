import { Link } from 'react-router-dom'
import { Button } from '../components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-32 text-center">
      <p className="font-mono text-[13px] text-molten">404</p>
      <h1 className="mt-4 text-title font-semibold text-fg">This page doesn’t exist.</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-fg-dim">
        The link may be broken, or the project was never deployed. Head back and start from the top.
      </p>
      <Button as={Link} to="/" className="mt-7">
        Back to home
      </Button>
    </div>
  )
}
