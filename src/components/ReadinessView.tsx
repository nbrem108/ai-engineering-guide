import { useMemo, useState } from 'react';
import { successProfiles } from '../data/profiles';
import type { Term } from '../data/types';
import { profileReadiness, readinessAcrossProfiles, verdictCopy, type AreaReadiness } from '../lib/readiness';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Meter, Stat } from './primitives';

/**
 * "How ready am I for this role?"
 *
 * Everything here is derived from the same review records as the rest of the
 * app; there is no separate score to keep. The view's job is to refuse to
 * flatter: the headline sits next to how much of the material has actually
 * been tested, and the reasons the verdict is not higher are shown as
 * sentences rather than being averaged out of sight.
 */
export function ReadinessView({
  records,
  onSelectTerm,
  onStartDrill,
}: {
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [profileId, setProfileId] = useState(successProfiles[0]?.id ?? '');
  const comparison = useMemo(() => readinessAcrossProfiles(records), [records]);
  const profile = successProfiles.find((item) => item.id === profileId) ?? successProfiles[0];
  const readiness = useMemo(() => profileReadiness(profile, records), [profile, records]);

  const verdict = verdictCopy[readiness.verdict];
  const percent = Math.round(readiness.score * 100);
  const coverage = Math.round(readiness.coverage * 100);

  return (
    <div className="readinessView">
      <section className="panel readinessPicker">
        <div className="panelHeader">
          <h3>Which role does your record actually support?</h3>
        </div>
        <p className="panelNote">
          Scored from your own reviews, not from a separate quiz. Every area counts the same regardless of how many
          concepts it holds, and anything you have never been asked about counts as zero rather than being left out of
          the average.
        </p>
        <div className="profileTabs" role="tablist" aria-label="Success profiles">
          {comparison.map((item) => (
            <button
              key={item.profile.id}
              type="button"
              role="tab"
              aria-selected={item.profile.id === profile.id}
              className={`profileTab ${item.profile.id === profile.id ? 'active' : ''}`}
              onClick={() => setProfileId(item.profile.id)}
            >
              <strong>{item.profile.title}</strong>
              <span>
                {item.verdict === 'unmeasured' ? 'Not measured' : `${Math.round(item.score * 100)}%`}
              </span>
              <Meter value={item.score} label={item.profile.title} />
            </button>
          ))}
        </div>
      </section>

      <section className="panel readinessHero">
        <div className="readinessHeadline">
          <div>
            <h2>{profile.title}</h2>
            <p className="readinessBlurb">{profile.blurb}</p>
            {profile.basis === 'inferred' && (
              <p className="readinessBasis">
                Assembled from how the supplied role documents describe this role, not transcribed from one of its own.
                Treat the areas as a starting point to argue with.
              </p>
            )}
          </div>
          <div className="readinessScore">
            <strong>{readiness.verdict === 'unmeasured' ? '—' : `${percent}%`}</strong>
            <span className={`verdictPill verdict-${readiness.verdict}`}>{verdict.label}</span>
          </div>
        </div>

        <Meter value={readiness.score} label={`${profile.title} readiness`} />

        <div className="readinessStats">
          <Stat label="Concepts covered" value={`${readiness.allTerms.length - readiness.untouched.length}/${readiness.allTerms.length}`} hint="Reviewed at least once" />
          <Stat label="Material tested" value={`${coverage}%`} hint="A score over untested material is a guess" />
          <Stat label="Confidently wrong" value={readiness.confidentMisses.length} hint="Answered wrong while certain" />
          <Stat label="Areas" value={readiness.areas.length} />
        </div>

        <p className="readinessVerdictNote">{verdict.blurb}</p>

        <div className="readinessActions">
          <button type="button" className="primary" onClick={() => onStartDrill(readiness.allTerms, `${profile.title} readiness check`)}>
            Take the readiness check
          </button>
          {readiness.ranked[0] && readiness.ranked[0].terms.length > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => onStartDrill(readiness.ranked[0].terms, `${profile.title} · ${readiness.ranked[0].area.title}`)}
            >
              Drill the weakest area
            </button>
          )}
          {readiness.confidentMisses.length > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => onStartDrill(readiness.confidentMisses, `${profile.title} · confident misses`)}
            >
              Fix {readiness.confidentMisses.length} confident {readiness.confidentMisses.length === 1 ? 'miss' : 'misses'}
            </button>
          )}
        </div>
      </section>

      {readiness.limits.length > 0 && (
        <section className="panel warn readinessLimits">
          <div className="panelHeader">
            <h3>Why it is not higher</h3>
          </div>
          <ul>
            {readiness.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <div className="panelHeader">
          <h3>This role is judged on</h3>
        </div>
        <p className="readinessSuccess">{profile.successLooksLike}</p>

        <div className="areaList">
          {readiness.ranked.map((item, index) => (
            <AreaRow
              key={item.area.id}
              item={item}
              rank={index}
              records={records}
              profileTitle={profile.title}
              onSelectTerm={onSelectTerm}
              onStartDrill={onStartDrill}
            />
          ))}
        </div>
      </section>

      <section className="panel readinessNotSuccess">
        <div className="panelHeader">
          <h3>Not success</h3>
        </div>
        <p className="panelNote">
          Taken from the role profile. These are the failure modes it names explicitly, and they are worth more than the
          percentage above.
        </p>
        <ul>
          {profile.notSuccess.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AreaRow({
  item,
  rank,
  records,
  profileTitle,
  onSelectTerm,
  onStartDrill,
}: {
  item: AreaReadiness;
  rank: number;
  records: Record<string, ReviewRecord>;
  profileTitle: string;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [open, setOpen] = useState(rank === 0);
  const percent = Math.round(item.mastery * 100);

  return (
    <div className={`areaRow ${item.confidentMisses.length > 0 ? 'warn' : ''}`}>
      <button type="button" className="areaHeader" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="areaLabel">
          <h4>{item.area.title}</h4>
          <p>{item.area.expectation}</p>
        </div>
        <div className="areaScore">
          <BandPill band={item.band} />
          <strong>{item.studied === 0 ? '—' : `${percent}%`}</strong>
          <small>
            {item.studied}/{item.total} tested
          </small>
        </div>
      </button>

      <Meter value={item.mastery} label={item.area.title} />

      {open && (
        <div className="areaBody">
          <div className="stageTerms">
            {item.terms.map((term) => (
              <button key={term.id} type="button" className="stageTerm" onClick={() => onSelectTerm(term.id)}>
                <span>{term.title}</span>
                {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="secondary stageDrill"
            onClick={() => onStartDrill(item.terms, `${profileTitle} · ${item.area.title}`)}
          >
            Drill this area
          </button>
        </div>
      )}
    </div>
  );
}
