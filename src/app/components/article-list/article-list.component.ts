import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Article } from '../../models/article.model';
import { ArticleService } from '../../services/article.service';
import { AnnotationService } from '../../services/annotation.service';

@Component({
  selector: 'app-article-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './article-list.component.html',
  styleUrl: './article-list.component.scss',
})
export class ArticleListComponent implements OnInit, OnDestroy {
  articles: Article[] = [];
  private destroy$ = new Subject<void>();

  constructor(
    private articleService: ArticleService,
    private annotationService: AnnotationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.articleService
      .getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe(list => (this.articles = list));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  createArticle(): void {
    this.router.navigate(['/articles', 'new']);
  }

  openArticle(id: string): void {
    this.router.navigate(['/articles', id]);
  }

  editArticle(event: Event, id: string): void {
    event.stopPropagation();
    this.router.navigate(['/articles', id, 'edit']);
  }

  deleteArticle(event: Event, id: string): void {
    event.stopPropagation();
    if (confirm('Удалить статью?')) {
      this.annotationService.deleteByArticle(id);
      this.articleService.delete(id);
    }
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
