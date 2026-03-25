import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Annotation } from '../models/annotation.model';
import { StorageService } from './storage.service';
import { generateId } from '../utils/id';

const STORAGE_KEY = 'annotations_data';

@Injectable({ providedIn: 'root' })
export class AnnotationService {
  private annotations$: BehaviorSubject<Annotation[]>;

  constructor(private storage: StorageService) {
    this.annotations$ = new BehaviorSubject<Annotation[]>(this.loadAll());
  }

  getByArticle(articleId: string): Observable<Annotation[]> {
    return this.annotations$.pipe(
      map(list => list.filter(a => a.articleId === articleId))
    );
  }

  getByArticleSync(articleId: string): Annotation[] {
    return this.annotations$.value.filter(a => a.articleId === articleId);
  }

  create(
    articleId: string,
    startOffset: number,
    endOffset: number,
    color: string,
    note: string,
    selectedText: string
  ): Annotation {
    const annotation: Annotation = {
      id: generateId(),
      articleId,
      startOffset,
      endOffset,
      color,
      note,
      selectedText,
    };
    const list = [...this.annotations$.value, annotation];
    this.persist(list);
    return annotation;
  }

  update(id: string, color: string, note: string): Annotation | null {
    const list = this.annotations$.value;
    const idx = list.findIndex(a => a.id === id);
    if (idx === -1) return null;
    const updated: Annotation = { ...list[idx], color, note };
    const next = [...list];
    next[idx] = updated;
    this.persist(next);
    return updated;
  }

  delete(id: string): void {
    const list = this.annotations$.value.filter(a => a.id !== id);
    this.persist(list);
  }

  deleteByArticle(articleId: string): void {
    const list = this.annotations$.value.filter(a => a.articleId !== articleId);
    this.persist(list);
  }

  private loadAll(): Annotation[] {
    return this.storage.get<Annotation[]>(STORAGE_KEY) ?? [];
  }

  private persist(list: Annotation[]): void {
    this.storage.set(STORAGE_KEY, list);
    this.annotations$.next(list);
  }
}
