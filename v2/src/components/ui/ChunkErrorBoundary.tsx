import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ChunkErrorBoundaryProps {
  label: string;
  onReset?: () => void;
  children: ReactNode;
}

interface ChunkErrorBoundaryState {
  failed: boolean;
  retryKey: number;
}

export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = { failed: false, retryKey: 0 };

  static getDerivedStateFromError(): Partial<ChunkErrorBoundaryState> {
    return { failed: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo): void {
    // Recovery UI provides explicit Retry or Reload controls.
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="v2-card" role="alert" data-testid="chunk-error-fallback">
          <p className="v2-muted" style={{ margin: '0 0 0.75rem' }}>
            Unable to load {this.props.label}. Check your connection and try again.
          </p>
          <div className="v2-tag-row">
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={() => {
                this.props.onReset?.();
                this.setState((prev) => ({
                  failed: false,
                  retryKey: prev.retryKey + 1,
                }));
              }}
            >
              Retry
            </button>
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return <div key={this.state.retryKey}>{this.props.children}</div>;
  }
}
