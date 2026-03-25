import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Article } from '../models/article.model';
import { StorageService } from './storage.service';
import { generateId } from '../utils/id';

const STORAGE_KEY = 'annotations_articles';

@Injectable({ providedIn: 'root' })
export class ArticleService {
  private articles$: BehaviorSubject<Article[]>;

  constructor(private storage: StorageService) {
    this.articles$ = new BehaviorSubject<Article[]>(this.loadAll());
  }

  getAll(): Observable<Article[]> {
    return this.articles$.asObservable();
  }

  getById(id: string): Article | undefined {
    return this.articles$.value.find(a => a.id === id);
  }

  create(title: string, content: string): Article {
    const now = new Date().toISOString();
    const article: Article = {
      id: generateId(),
      title,
      content,
      createdAt: now,
      updatedAt: now,
    };
    const list = [...this.articles$.value, article];
    this.persist(list);
    return article;
  }

  update(id: string, title: string, content: string): Article | null {
    const list = this.articles$.value;
    const idx = list.findIndex(a => a.id === id);
    if (idx === -1) return null;
    const updated: Article = {
      ...list[idx],
      title,
      content,
      updatedAt: new Date().toISOString(),
    };
    const next = [...list];
    next[idx] = updated;
    this.persist(next);
    return updated;
  }

  delete(id: string): void {
    const list = this.articles$.value.filter(a => a.id !== id);
    this.persist(list);
  }

  private loadAll(): Article[] {
    return this.storage.get<Article[]>(STORAGE_KEY) ?? [];
  }

  private persist(list: Article[]): void {
    this.storage.set(STORAGE_KEY, list);
    this.articles$.next(list);
  }
}
