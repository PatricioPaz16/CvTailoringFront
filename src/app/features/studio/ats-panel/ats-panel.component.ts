import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { StudioStore } from '../services/studio.store';
import { Seniority } from '../models/tailoring.models';
import { hasTerm } from '../utils/cv-labels';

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
  /** Vecinas de lo que la persona ya tiene (Git → GitHub) y que su CV aún no nombra. */
  protected readonly variants = computed(() => {
    const keywords = this.store.result()?.offer.keywords ?? [];
    const matched = this.store.ats()?.matched ?? [];
    // Sin el contacto: un enlace a github.com no cuenta como habilidad.
    const text = JSON.stringify({ ...this.store.cv(), contact: null });
    const seen = new Set(keywords.map((k) => k.term.toLowerCase()));
    return keywords
      .filter((k) => matched.includes(k.term))
      .map(({ term, related = [] }) => ({
        term,
        options: related.filter((option) => {
          const key = option.toLowerCase();
          return !hasTerm(text, option) && !seen.has(key) && seen.add(key);
        }),
      }))
      .filter(({ options }) => options.length);
  });
  protected readonly delta = computed(() => {
    const before = this.store.result()?.scoreBefore;
    const now = this.store.ats()?.score;
    return before === undefined || now === undefined ? 0 : now - before;
  });
}
