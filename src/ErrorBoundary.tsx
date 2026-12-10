import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = {
  /** Rendered in place of the children after a failure; receives a reset callback. */
  fallback: (reset: () => void) => ReactNode
  /** Reset the boundary whenever this value changes (for example a screen route). */
  resetKey?: unknown
  children: ReactNode
}

type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('A screen failed to render', error, info.componentStack)
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.reset()
  }

  reset = () => this.setState({ failed: false })

  render() {
    return this.state.failed ? this.props.fallback(this.reset) : this.props.children
  }
}
