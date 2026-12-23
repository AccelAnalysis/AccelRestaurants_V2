import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-background text-text flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-surface-highlight rounded-lg p-6 text-center space-y-4">
            <h1 className="text-2xl font-bold text-primary">Something went wrong</h1>
            <p className="text-sm text-text-secondary">
              An unexpected error interrupted this screen. Your saved data is safe.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                className="ui-button ui-button-primary"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
              <a href="/" className="ui-button ui-button-secondary">
                Return home
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
