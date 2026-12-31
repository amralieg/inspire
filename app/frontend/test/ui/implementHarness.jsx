import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import HarnessApp from './HarnessApp.jsx';
import PermissionHost from '../../src/components/PermissionHost';

const params = new URLSearchParams(window.location.search);

// C65-WIZRESET: the root always holds this element. A harness page whose whole UI is a portal into <body> (the Build wizard) would
// otherwise leave the root empty, and the boot guard (shared/bootGuard.js) reads an empty root as a dead boot and reloads the page.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <div data-harness-root="">
      {params.get('open') !== 'app' && <PermissionHost />}
      <HarnessApp
        open={params.get('open')}
        nest={params.get('nest') === '1'}
        discoveryType={params.get('discovery') || 'Standard Discovery'}
        step={params.get('step') || ''}
        run={params.get('run') || ''}
      />
    </div>
  </StrictMode>,
);
