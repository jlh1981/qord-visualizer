import { QORD_LOG } from '../data/qord-log';
import { parseQordLog } from '../lib/parse-log';
import QordVisualizer from '../components/QordVisualizer';
import Window from '../components/Window';

export default function Home() {
  const nodes = QORD_LOG ? parseQordLog(QORD_LOG) : [];

  return (
    <>
      <div className="site-header">
        <span className="site-header-logo">QORD</span>
        <span className="site-header-right">visualizer</span>
      </div>
      <div className="main">
        {nodes.length > 0 ? (
          <>
            <Window title="your qord" className="hero-window">
              <div className="empty-state">
                <div className="section-heading" style={{ marginBottom: 12 }}>
                  {nodes.length} entries. {Object.keys(
                    nodes.reduce((acc, n) => { acc[n.phase] = true; return acc; }, {})
                  ).length} phases.
                </div>
                <div className="section-text">
                  Toggle between the three views. See what gets lost at each boundary. Then click a shape and go deep.
                </div>
              </div>
            </Window>
            <QordVisualizer nodes={nodes} />
          </>
        ) : (
          <Window title="setup" className="hero-window">
            <div className="empty-state">
              <div className="section-heading" style={{ marginBottom: 16 }}>
                No qord log found.
              </div>
              <div className="section-text" style={{ marginBottom: 20 }}>
                Add your qord log as <code>qord-log.md</code> in the project root, then run <code>npm run setup</code>. If running locally, restart the dev server. If deployed, commit and push to trigger a rebuild.
              </div>
              <div className="section-text" style={{ marginBottom: 20 }}>
                Need to generate a log? Use the Qord Protocol prompts at{' '}
                <a href="https://theqord.com/protocol" style={{ color: '#000' }}>theqord.com/protocol</a>.
              </div>
            </div>
          </Window>
        )}
        <div className="footer">
          Built with the <a href="https://theqord.com">Qord Protocol</a>
        </div>
      </div>
    </>
  );
}
