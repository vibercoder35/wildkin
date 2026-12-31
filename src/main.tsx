import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/nunito-sans';
import './index.css';
import './styles/title-map.css';
import './styles/battle.css';
import './styles/screens.css';
import './styles/events.css';
import './styles/title-extras.css';
import './styles/field-guide.css';
import './styles/backup.css';
import './styles/run-extras.css';
import './styles/art-upgrade.css';
import './styles/accessibility.css';
import App from './App';
import { registerServiceWorker } from './pwa';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

// No StrictMode: combat timers, audio and run finalization must run exactly once.
createRoot(container).render(<App />);

registerServiceWorker();
