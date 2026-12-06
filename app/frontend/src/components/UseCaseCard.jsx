import { Archive, ArchiveRestore, Heart, Star } from 'lucide-react';
import ImplementCardActions from './ImplementCardActions';
import UseCaseAssets from './UseCaseAssets';
import InspireScoreBadge from './InspireScoreBadge';
import UseCaseDetailBody from './UseCaseDetailBody';
import { FeedbackChip, StrategyChip } from './UseCaseStrategyDetail';
import QualityBarChip, { QualityBarReason } from './QualityBarChip';
import { bestOfBestLabel } from '../lib/v130UseCase';
import { KIND_INFORMATIONAL_LABEL, KIND_INFORMATIONAL_TITLE, kindChipStyle } from '../lib/useCaseKind';
import {
  cardTitlesOfUseCase,
  fieldOf,
  inspireScoreFromUc,
  isNumericPriorityString,
  priorityPillClass,
} from '../lib/useCaseFields';
import PendingChips from './results/PendingChips';
import ValueEstimateLine from './ValueEstimateLine';
import ValueBadge from './ValueBadge';
import { tierColors } from '../lib/docgen/designs/ucCharts.js';
import { TIERS } from '../../../shared/useCaseTier.mjs';
import CardValueLine from './CardValueLine';
import { boxModel, DeepValue } from './ValueBox';
import ValueHow from './ValueHow';
import { reviewLineOf, shownYearly } from '../lib/valueWizard.js';
import { UseCaseNameNotes, UseCaseNameTitle } from './UseCaseNameEditor';
import { useUseCaseRename } from '../lib/useCaseRename';

const s = (v) => (v == null ? '' : String(v));

export default function UseCaseCard(props) {
  if (!props.uc || typeof props.uc !== 'object') return null;
  return <UseCaseCardBody {...props} />;
}

function UseCaseCardBody({
  uc,
  index,
  tier = '',
  expanded,
  onToggle,
  isFavorite,
  onToggleFavorite,
  pendingKinds = [],
  implementStatus = null,
  onImplement,
  onOpenMvp,
  notebookUrl = '',
  assetLinks = [],
  assetUseCaseId = '',
  assetFlags = null,
  isArchived = false,
  onRename,
  onReadOnly,
  liveAppStale = false,
  onUpdateLiveApp,
  onToggleArchive,
  v130 = null,
  feedbackCurrent,
  useCaseValue = null,
  estimate = null,
  onSetRule = null,
  yearly = null,
  valueSummary = null,
  valueReview = null,
  canCalculate = false,
  onCalculate = null,
  onEdit = null, onManual, onHistory,
  calculating = false,
  selection = null,
  ...detailProps
}) {
  const u = uc;
  const { title: titlePlain, subtitle: subtitleText } = cardTitlesOfUseCase(u, index);
  const domain = s(u._domain || u['Business Domain'] || u.domain);
  const subdomain = s(u.Subdomain);
  const ucType = s(u.type);
  const technique = s(fieldOf(u, 'Analytics Technique', 'analytics_technique'));
  const priority = s(u.Priority || u.priority);
  const inspireScoreNum = inspireScoreFromUc(u);
  const showPriorityPill = !!(priority && inspireScoreNum == null && !isNumericPriorityString(priority));
  const kind = v130?.kind || null;
  const rename = useUseCaseRename(titlePlain, onRename, onReadOnly);
  // FX-38b (REQ-453, W16 D24): once a value is saved the box is the only value on the card; the older estimate text goes.
  // FX-87 (REQ-485): one value call to action: with the Calculate box on the card, the "Set a money rule" line goes.
  const showsCalculate = canCalculate && ['none', 'not_estimated'].includes(boxModel({ yearly, summary: valueSummary }).state);
  const savedValue = Boolean(yearly?.total || (Array.isArray(yearly?.entries) && yearly.entries.length));

  return (
    <div className="bg-surface border border-border/70 rounded-xl overflow-hidden shadow-elevated lift-on-hover hover:border-db-red/25">
      <div className="flex items-center gap-0">
        {selection && (
          <input
            type="checkbox"
            data-use-case-select=""
            className="ms-3 shrink-0"
            aria-label={`Select ${titlePlain}`}
            checked={Boolean(selection.checked)}
            onChange={(e) => selection.onChange(e.target.checked)}
          />
        )}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
          className={`ps-3 pe-1 py-4 shrink-0 transition-smooth ${isFavorite ? 'text-db-red-fg' : 'text-text-tertiary hover:text-db-red-fg'}`}
          aria-pressed={isFavorite}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart size={16} className={isFavorite ? 'fill-current' : ''} />
        </button>
        <div
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse use case details' : 'Expand use case details'}
          onClick={onToggle}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggle();
            }
          }}
          className="flex-1 flex items-center gap-3 px-3 py-4 text-start hover:bg-bg-subtle transition-smooth cursor-pointer"
        >
          <div className="flex-1 min-w-0">
            <div data-card-head="" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <UseCaseNameTitle text={titlePlain} rename={rename} />
                  {v130?.bestOfBest && (
                    <span
                      className="inline-flex items-center gap-1 text-caption sm:text-caption font-semibold uppercase tracking-[0.14em] px-2 py-0.5 rounded-md border shrink-0 leading-none text-warning-fg border-warning/35 bg-warning-bg"
                      title={bestOfBestLabel(v130.bestOfBest)}
                    >
                      <Star size={14} className="fill-current text-warning-fg" />
                      Best of Best{v130.bestOfBest.rank ? ` #${v130.bestOfBest.rank}` : ''}
                    </span>
                  )}
                  <QualityBarChip uc={u} />
                </div>
                {subtitleText && (
                  <p dir="auto" className="text-xs sm:text-sm text-text-secondary mt-1.5 leading-snug line-clamp-2">
                    {subtitleText}
                  </p>
                )}
                <QualityBarReason uc={u} className="mt-1" />
                {!savedValue && !(showsCalculate && estimate?.status === 'set_rule') && <ValueEstimateLine uc={u} estimate={estimate} onSetRule={onSetRule} className="mt-1" />}
                <ValueHow yearly={yearly} onOpen={onEdit} />
                {/* REQ-472 (c): the saved value's model review, the same line the dialog shows. */}
                {yearly && reviewLineOf(valueReview, yearly.total) && <p role="note" dir="auto" data-value-review="" className="mt-1 text-[12px] text-text-secondary">{reviewLineOf(valueReview, yearly.total)}</p>}
                {useCaseValue && (
                  <ValueBadge atStake={useCaseValue.at_stake} saved={useCaseValue.saved} measured={useCaseValue.measured} className="mt-2" compact />
                )}
              </div>
              <div data-card-boxes="" className="flex shrink-0 flex-wrap items-start gap-3 pb-3">
                <InspireScoreBadge score={u.inspire_match_score ?? inspireScoreNum} match={u.inspire_match_score != null} />
                <CardValueLine yearly={shownYearly(yearly, valueReview)} summary={valueSummary} canCalculate={canCalculate && !u['Deep Value']} onCalculate={onCalculate} onEdit={onEdit} onManual={onManual} onHistory={onHistory} calculating={calculating} />
              </div>
              <DeepValue deep={u['Deep Value']} canCalculate={canCalculate} onCalculate={onCalculate} />
            </div>
            <div className="flex items-center gap-2 flex-wrap mt-2">
              {kind && (
                <span
                  data-kind-chip={kind.id}
                  data-kind-family={kind.family}
                  className="max-w-full truncate text-caption px-2 py-0.5 rounded-full border font-semibold leading-none text-text-primary border-border"
                  style={kindChipStyle(kind.color)}
                  title={`${kind.familyLabel}: ${kind.question}`}
                >
                  {kind.familyLabel} · {kind.label}
                </span>
              )}
              {kind?.informational && (
                <span
                  data-kind-informational=""
                  className="text-caption px-2 py-0.5 rounded-full border leading-none text-text-secondary border-border bg-bg-subtle"
                  title={KIND_INFORMATIONAL_TITLE}
                >
                  {KIND_INFORMATIONAL_LABEL}
                </span>
              )}
              {kind && technique && (
                <span
                  data-technique-chip={technique}
                  dir="auto"
                  title={technique}
                  className="max-w-full truncate text-caption px-2 py-0.5 rounded-full border leading-none text-text-secondary border-border"
                  style={kindChipStyle(kind.color)}
                >
                  {technique}
                </span>
              )}
              <StrategyChip info={v130} strategy={detailProps.strategy} />
              {tier && (
                <span data-tier-badge={tier} className="text-caption px-2 py-0.5 rounded-full border font-semibold leading-none" style={{ color: tierColors()[TIERS.indexOf(tier)], borderColor: 'currentColor', background: 'color-mix(in srgb, currentColor 10%, transparent)' }}>
                  {tier}
                </span>
              )}
              <FeedbackChip status={feedbackCurrent?.status || v130?.feedbackStatus} />
              {showPriorityPill && (
                <span dir="auto" className={`text-caption px-2 py-0.5 rounded-full border font-semibold ${priorityPillClass(priority)}`}>
                  {priority}
                </span>
              )}
            </div>
            <PendingChips kinds={pendingKinds} className="mt-1.5" />
            <div data-use-case-meta="" className="text-caption text-text-tertiary mt-1.5 leading-snug break-words">
              {[domain || 'Unknown', subdomain, (kind ? '' : technique) || ucType].filter(Boolean).map((part, i) => (
                <span key={i}>{i > 0 && ' · '}<bdi>{part}</bdi></span>
              ))}
            </div>
          </div>
        </div>
        {typeof onToggleArchive === 'function' && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleArchive(); }}
            className="pe-3 ps-1 py-4 shrink-0 text-text-tertiary hover:text-text-primary transition-smooth"
            aria-label={isArchived ? 'Unarchive use case' : 'Archive use case'}
            title={isArchived ? 'Unarchive: move it back to Active' : 'Archive: hide it from the Active list'}
            data-card-archive={isArchived ? 'archived' : 'active'}
          >
            {isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
          </button>
        )}
      </div>

      <ImplementCardActions status={implementStatus} onImplement={onImplement} onOpen={onOpenMvp} notebookUrl={notebookUrl} links={assetLinks} />
      <UseCaseAssets useCaseId={assetUseCaseId} flags={assetFlags} />

      {expanded && typeof onRename === 'function' && (
        <UseCaseNameNotes name={s(u.user_use_case_name) || s(u.Name)} originalName={s(u.original_name)} onSave={onRename} liveAppStale={liveAppStale} onUpdateLiveApp={onUpdateLiveApp} />
      )}
      {expanded && (
        <UseCaseDetailBody
          uc={u}
          className="border-t border-border px-5 py-5 bg-panel space-y-4"
          v130={v130}
          valueEstimate={estimate}
          yearly={shownYearly(yearly, valueReview)}
          feedbackCurrent={feedbackCurrent}
          {...detailProps}
        />
      )}
    </div>
  );
}
