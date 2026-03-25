import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ArticleService } from '../../services/article.service';
import { Article } from '../../models/article.model';

@Component({
  selector: 'app-article-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './article-editor.component.html',
  styleUrl: './article-editor.component.scss',
})
export class ArticleEditorComponent implements OnInit {
  title = '';
  content = '';
  isEdit = false;
  articleId: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private articleService: ArticleService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.articleId = id;
      this.isEdit = true;
      const article = this.articleService.getById(id);
      if (article) {
        this.title = article.title;
        this.content = article.content;
      } else {
        this.router.navigate(['/']);
      }
    }
  }

  save(): void {
    const trimmedTitle = this.title.trim();
    const trimmedContent = this.content.trim();
    if (!trimmedTitle || !trimmedContent) return;

    if (this.isEdit && this.articleId) {
      this.articleService.update(this.articleId, trimmedTitle, trimmedContent);
      this.router.navigate(['/articles', this.articleId]);
    } else {
      const article = this.articleService.create(trimmedTitle, trimmedContent);
      this.router.navigate(['/articles', article.id]);
    }
  }

  cancel(): void {
    if (this.isEdit && this.articleId) {
      this.router.navigate(['/articles', this.articleId]);
    } else {
      this.router.navigate(['/']);
    }
  }
}
