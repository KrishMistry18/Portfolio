import './shared/labActive.css';
import {
  Component,
  lazy,
  Suspense,
  useMemo,
  useState,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Card } from '../../components/ui/Card';

function LabShellCard({
  gameTitle,
  closeLabel,
  onClose,
  children,
}: {
  gameTitle: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Card elevated className="v2-lab-card">
      <div className="v2-card-top">
        <h3 className="v2-card-title">{gameTitle}</h3>
        <button
          type="button"
          className="v2-btn v2-btn-secondary"
          onClick={onClose}
        >
          {closeLabel}
        </button>
      </div>
      {children}
    </Card>
  );
}

interface GameErrorBoundaryProps {
  gameTitle: string;
  retryKey: number;
  onRetry: () => void;
  onClose: () => void;
  children: ReactNode;
}

interface GameErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class GameErrorBoundary extends Component<
  GameErrorBoundaryProps,
  GameErrorBoundaryState
> {
  constructor(props: GameErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): GameErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Failed to load interactive 3D module.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error UI provides explicit Retry and Close controls cleanly.
  }

  componentDidUpdate(prevProps: GameErrorBoundaryProps): void {
    if (prevProps.retryKey !== this.props.retryKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <LabShellCard
          gameTitle={this.props.gameTitle}
          closeLabel="Close"
          onClose={this.props.onClose}
        >
          <div className="v2-lab-fallback-box" role="alert">
            <strong>Unable to load {this.props.gameTitle}</strong>
            <p className="v2-muted" style={{ fontSize: '0.84rem' }}>
              {this.state.errorMessage}
            </p>
            <div className="v2-tag-row" style={{ marginTop: '0.75rem' }}>
              <button
                type="button"
                className="v2-btn v2-btn-primary"
                onClick={this.props.onRetry}
              >
                Retry
              </button>
              <button
                type="button"
                className="v2-btn v2-btn-secondary"
                onClick={this.props.onClose}
              >
                Cancel
              </button>
            </div>
          </div>
        </LabShellCard>
      );
    }
    return this.props.children;
  }
}

interface LazyGameHostProps<P extends object> {
  gameTitle: string;
  loader: () => Promise<{ default: ComponentType<P> }>;
  componentProps: P;
  onClose: () => void;
}

export function LazyGameHost<P extends object>({
  gameTitle,
  loader,
  componentProps,
  onClose,
}: LazyGameHostProps<P>) {
  const [retryCount, setRetryCount] = useState(0);

  // Re-create React.lazy on retryCount increment so a previously rejected dynamic import
  // can be re-fetched cleanly instead of displaying a cached rejection forever.
  const LazyModule = useMemo(() => {
    void retryCount;
    return lazy(loader);
  }, [loader, retryCount]);

  return (
    <GameErrorBoundary
      gameTitle={gameTitle}
      retryKey={retryCount}
      onRetry={() => setRetryCount((n) => n + 1)}
      onClose={onClose}
    >
      <Suspense
        fallback={
          <LabShellCard
            gameTitle={gameTitle}
            closeLabel="Cancel"
            onClose={onClose}
          >
            <div
              className="v2-lab-viewport"
              role="status"
              aria-live="polite"
            >
              <div className="v2-lab-viewport-inner">
                <span className="v2-mono-label">
                  Loading Three.js engine module…
                </span>
              </div>
            </div>
          </LabShellCard>
        }
      >
        <LazyModule {...componentProps} />
      </Suspense>
    </GameErrorBoundary>
  );
}

export default LazyGameHost;
