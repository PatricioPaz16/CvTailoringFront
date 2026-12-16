import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { StudioStore } from '../services/studio.store';
import { Seniority } from '../models/tailoring.models';

const SENIORITY_LABEL: Record<Seniority, string> = {
  intern: 'Prácticas',
  junior: 'Junior',
  mid: 'Semi senior',
  senior: 'Senior',
  lead: 'Liderazgo técnico',
  executive: 'Dirección',
  unspecified: '',
};

@Component({
  selector: 'app-ats-panel',
  templateUrl: './ats-panel.component.html',
  styleUrl: './ats-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtsPanelComponent {
  protected readonly store = inject(StudioStore);

  protected readonly offerLine = computed(() => {
    const offer = this.store.result()?.offer;
    if (!offer) return '';
    return [offer.company, SENIORITY_LABEL[offer.seniority]].filter(Boolean).join(', ');
  });
  protected readonly delta = computed(() => {
    const before = this.store.result()?.scoreBefore;
    const now = this.store.ats()?.score;
    return before === undefined || now === undefined ? 0 : now - before;
  });
}
