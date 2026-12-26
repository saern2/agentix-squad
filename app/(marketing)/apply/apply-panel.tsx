'use client';
import { useState } from 'react';
import ApplicationForm, { type Applicant } from '../../application-form';
import { pathwayLabel, type Pathway } from '@/lib/application';

/** Shows the pathway carried over from the button the visitor clicked, and lets them switch it at any step. */
export default function ApplyPanel({ initial, applicant }: { initial: Pathway; applicant: Applicant | null }) {
  const [pathway, setPathway] = useState<Pathway>(initial);
  const other: Pathway = pathway === 'paid' ? 'scholarship' : 'paid';
  return (
    <div>
      {!applicant?.applied && <p className="m-chosen" aria-live="polite">Applying for: <strong>{pathwayLabel(pathway)}</strong><button type="button" onClick={() => setPathway(other)}>Switch to {pathwayLabel(other).toLowerCase()}</button></p>}
      <ApplicationForm pathway={pathway} onPathwayChange={setPathway} applicant={applicant} />
    </div>
  );
}
