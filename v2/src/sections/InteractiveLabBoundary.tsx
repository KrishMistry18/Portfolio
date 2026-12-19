import { SectionHeader } from '../components/ui/SectionHeader';
import { AssistantBoundary } from '../features/assistant/AssistantBoundary';
import { ThreeBoundary } from '../features/three/ThreeBoundary';

export function InteractiveLabBoundary() {
  return (
    <section
      id="interactive-lab"
      aria-labelledby="interactive-lab-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="interactive-lab-heading"
          eyebrow="/ PHASE P1 MIGRATION BOUNDARIES"
          title="Interactive 3D & Assistant Architecture"
          subtitle="Explicit P1 boundaries; playable Three.js Chess, Rubik's Cube, and AI Assistant remain live in the root legacy app until P2/P3 parity."
        />

        <div className="v2-cards-grid">
          <ThreeBoundary
            title="Playable 3D Chess + Minimax AI"
            legacySource="index.html#L5785-L6139"
            dependencies={['three', 'chess.js', 'WebGL']}
            description="Preserves procedural 3D pieces, orbit/raycast controls, legal move highlights, depth-2 alpha-beta minimax AI, and reset state."
          />
          <ThreeBoundary
            title="Interactive 3D Rubik's Cube"
            legacySource="index.html#L5588-L5783"
            dependencies={['three', 'WebGL']}
            description="Preserves 27 physical cubelets, 9 face/slice quaternion turns, move queue, swipe-on-cubelet turns, orbit drag, shuffle, and reset."
          />
          <AssistantBoundary />
        </div>
      </div>
    </section>
  );
}
