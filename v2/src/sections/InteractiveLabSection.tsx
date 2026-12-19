import { SectionHeader } from '../components/ui/SectionHeader';
import { AssistantBoundary } from '../features/assistant/AssistantBoundary';
import { ThreeBoundary } from '../features/three/ThreeBoundary';

export function InteractiveLabSection() {
  return (
    <section id="lab" aria-labelledby="lab-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="lab-heading"
          eyebrow="/ INTERACTIVE LAB"
          title="3D Chess, Rubik's Cube & AI Assistant"
          subtitle="Signature interactive experiments reserved here with explicit migration boundaries. Full playable Three.js scenes remain live in the root legacy application until Phase P4 and P7 parity."
        />

        <div className="v2-lab-grid">
          <ThreeBoundary
            title="Playable 3D Chess + Minimax AI"
            legacySource="index.html#L5785-L6139"
            dependencies={['three', 'chess.js', 'WebGL']}
            description="Preserves procedural 3D chess pieces, pointer raycast selection, legal move markers, orbital camera controls, difficulty-weighted depth-2 alpha-beta minimax AI, move status updates, and game reset."
            controlsPreview={[
              'Orbit / Zoom Board',
              'Select Piece & Legal Moves',
              'New Game Reset',
            ]}
          />

          <ThreeBoundary
            title="Interactive 3D Rubik's Cube"
            legacySource="index.html#L5588-L5783"
            dependencies={['three', 'WebGL']}
            description="Preserves 27 physical cubelets, 9 quaternion face and middle-slice turns, queued animations, swipe-on-cubelet face gestures, orbit drag, shuffle, and reset."
            controlsPreview={[
              '9 Face & Slice Turns',
              'Shuffle & Reset',
              'Swipe / Orbit Camera',
            ]}
          />
        </div>

        <div className="v2-lab-assistant-slot">
          <AssistantBoundary />
        </div>
      </div>
    </section>
  );
}
