import AvatarMenu from './AvatarMenu.jsx';
import { ValueChip } from './ValueCounter.jsx';
import Switcher from './Switcher.jsx';

export default function AppHeader({ app, logo, shown, page, hub, summaries, admin, genieFull, go, onOpen, onScreen, onGenie, chrome, sections, section, onSection, counts, onTour, canTour }) {
  return (
    <header className="top" data-genie-open={genieFull ? 'true' : 'false'}>
      <div className="top-l">
        <div className="mark" title={app.title}>
          <span className="mark-tile logo"><img src={logo} alt="" width="22" height="22" /></span>
          <span className="mark-t"><b>{app.title}</b></span>
        </div>
      </div>
      <div className="top-c">
        <Switcher pages={shown} page={page} hub={hub} summaries={summaries} onPick={go} onOpen={onOpen} siblings={app.siblings || []} />
      </div>
      <div className="top-r">
        {page && !admin && (
          <div className="mode-switch" role="group" aria-label="How to work" data-mode-switch>
            <button type="button" className="mode-b" data-mode="screen" aria-pressed={!genieFull} onClick={onScreen}>Screen</button>
            <button type="button" className="mode-b" data-mode="genie" data-tour="genie" aria-pressed={genieFull} onClick={onGenie}>Genie</button>
          </div>
        )}
        <span className="top-value" data-top-value>{page && !admin && <ValueChip page={page} />}</span>
        <AvatarMenu user={app.user} chrome={chrome} page={page} app={app} sections={sections} section={section} onSection={onSection} counts={counts} onTour={onTour} canTour={canTour} />
      </div>
    </header>
  );
}
