import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
} from '@angular/core';

import { ItemActionsComponent } from '../item-actions/item-actions.component';
import { ListFieldComponent } from '../list-field/list-field.component';
import { CvContact, CvDocument, CvLink, SectionId } from '../models/cv.models';
import { StudioStore } from '../services/studio.store';
import { TextFieldComponent } from '../text-field/text-field.component';

type ListSection = Exclude<SectionId, 'contact' | 'summary'>;

const NEW_ITEM: { [K in ListSection]: () => CvDocument[K][number] } = {
  experience: () => ({ role: '', company: '', location: '', start: '', end: '', bullets: [''] }),
  projects: () => ({ name: '', url: '', description: '', tech: [] }),
  education: () => ({ degree: '', institution: '', start: '', end: '', details: '' }),
  skills: () => ({ name: '', items: [] }),
  languages: () => ({ name: '', level: '' }),
  extras: () => ({ title: 'Certificaciones', items: [] }),
};

function moveItem<T>(list: T[], index: number, step: -1 | 1): void {
  list.splice(index + step, 0, ...list.splice(index, 1));
}

@Component({
  selector: 'app-content-editor',
  imports: [ItemActionsComponent, ListFieldComponent, TextFieldComponent],
  templateUrl: './content-editor.component.html',
  styleUrl: './content-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContentEditorComponent {
  protected readonly store = inject(StudioStore);
  protected readonly cv = this.store.cv;

  protected readonly sections: { id: SectionId; label: string }[] = [
    { id: 'contact', label: 'Datos y enlaces' },
    { id: 'summary', label: 'Resumen' },
    { id: 'experience', label: 'Experiencia' },
    { id: 'projects', label: 'Proyectos' },
    { id: 'education', label: 'Educación' },
    { id: 'skills', label: 'Habilidades' },
    { id: 'languages', label: 'Idiomas' },
    { id: 'extras', label: 'Certificaciones y otros' },
  ];

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const section = this.store.activeSection();
      if (section) {
        host.querySelector(`#section-${section}`)?.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  protected toggle(id: SectionId): void {
    this.store.activeSection.update((active) => (active === id ? null : id));
  }

  protected count(id: SectionId): number | null {
    const value = this.cv()[id];
    return Array.isArray(value) ? value.length : null;
  }

  protected patchContact(change: Partial<CvContact>): void {
    this.store.edit((cv) => Object.assign(cv.contact, change));
  }

  protected setSummary(summary: string): void {
    this.store.edit((cv) => (cv.summary = summary));
  }

  protected add<K extends ListSection>(section: K): void {
    this.store.edit((cv) => (cv[section] as CvDocument[K][number][]).push(NEW_ITEM[section]()));
  }

  protected patch<K extends ListSection>(
    section: K,
    index: number,
    change: Partial<CvDocument[K][number]>,
  ): void {
    this.store.edit((cv) => Object.assign(cv[section][index], change));
  }

  protected move(section: ListSection, index: number, step: -1 | 1): void {
    this.store.edit((cv) => moveItem<unknown>(cv[section], index, step));
  }

  protected remove(section: ListSection, index: number): void {
    this.store.edit((cv) => cv[section].splice(index, 1));
  }

  protected addBullet(job: number): void {
    this.store.edit((cv) => cv.experience[job].bullets.push(''));
  }

  protected setBullet(job: number, index: number, text: string): void {
    this.store.edit((cv) => (cv.experience[job].bullets[index] = text));
  }

  protected moveBullet(job: number, index: number, step: -1 | 1): void {
    this.store.edit((cv) => moveItem(cv.experience[job].bullets, index, step));
  }

  protected removeBullet(job: number, index: number): void {
    this.store.edit((cv) => cv.experience[job].bullets.splice(index, 1));
  }

  protected addLink(): void {
    this.store.edit((cv) => cv.contact.links.push({ label: 'Web', url: 'https://' }));
  }

  protected patchLink(index: number, change: Partial<CvLink>): void {
    this.store.edit((cv) => Object.assign(cv.contact.links[index], change));
  }

  protected moveLink(index: number, step: -1 | 1): void {
    this.store.edit((cv) => moveItem(cv.contact.links, index, step));
  }

  protected removeLink(index: number): void {
    this.store.edit((cv) => cv.contact.links.splice(index, 1));
  }
}
