import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Render error', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className='fallback'>
          <h2>页面出现异常</h2>
          <p>请刷新页面重试。</p>
        </div>
      )
    }

    return this.props.children
  }
}
