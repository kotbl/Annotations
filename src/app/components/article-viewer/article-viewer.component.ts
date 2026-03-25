import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Article } from '../../models/article.model';
import { Annotation } from '../../models/annotation.model';
import { ArticleService } from '../../services/article.service';
import { AnnotationService } from '../../services/annotation.service';

const ANNOTATION_COLORS = [
  '#FFEB3B',
  '#4FC3F7',
  '#81C784',
  '#FF8A65',
  '#CE93D8',
  '#EF5350',
];

@Component({
  selector: 'app-article-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './article-viewer.component.html',
  styleUrl: './article-viewer.component.scss',
})
export class ArticleViewerComponent implements OnInit, AfterViewInit, OnDestroy {
  article: Article | null = null;
  annotations: Annotation[] = [];
  colors = ANNOTATION_COLORS;

  // Создание аннотации
  showToolbar = false;
  toolbarX = 0;
  toolbarY = 0;
  selectedColor = ANNOTATION_COLORS[0];
  annotationNote = '';
  selectionStart = 0;
  selectionEnd = 0;
  selectionText = '';

  // Всплывающая подсказка
  showTooltip = false;
  tooltipX = 0;
  tooltipY = 0;
  tooltipAnnotation: Annotation | null = null;

  // Режим редактирования
  editingAnnotation: Annotation | null = null;
  editNote = '';
  editColor = '';

  @ViewChild('contentEl', { static: false }) contentEl!: ElementRef<HTMLDivElement>;

  private destroy$ = new Subject<void>();
  private viewReady = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private articleService: ArticleService,
    private annotationService: AnnotationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/']);
      return;
    }
    const article = this.articleService.getById(id);
    if (!article) {
      this.router.navigate(['/']);
      return;
    }
    this.article = article;

    this.annotationService
      .getByArticle(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(list => {
        this.annotations = list;
        if (this.viewReady) {
          this.renderAnnotations();
        }
      });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderAnnotations();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  editArticle(): void {
    if (this.article) {
      this.router.navigate(['/articles', this.article.id, 'edit']);
    }
  }

  onMouseUp(): void {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !this.contentEl) return;

    const range = selection.getRangeAt(0);
    const container = this.contentEl.nativeElement;

    // Проверяем, что выделение находится внутри области контента
    if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
      return;
    }

    const startOffset = this.getTextOffset(container, range.startContainer, range.startOffset);
    const endOffset = this.getTextOffset(container, range.endContainer, range.endOffset);

    if (startOffset === endOffset) return;

    this.selectionStart = Math.min(startOffset, endOffset);
    this.selectionEnd = Math.max(startOffset, endOffset);
    this.selectionText = this.article!.content.substring(this.selectionStart, this.selectionEnd);

    // Проверяем пересечение с существующими аннотациями
    if (this.hasOverlap(this.selectionStart, this.selectionEnd)) {
      selection.removeAllRanges();
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    this.toolbarX = rect.left - containerRect.left + rect.width / 2;
    this.toolbarY = rect.top - containerRect.top - 8;
    this.showToolbar = true;
    this.annotationNote = '';
    this.selectedColor = ANNOTATION_COLORS[0];
    this.editingAnnotation = null;
  }

  selectColor(color: string): void {
    this.selectedColor = color;
  }

  addAnnotation(): void {
    if (!this.article || !this.selectionText) return;

    this.annotationService.create(
      this.article.id,
      this.selectionStart,
      this.selectionEnd,
      this.selectedColor,
      this.annotationNote.trim(),
      this.selectionText
    );

    this.closeToolbar();
    window.getSelection()?.removeAllRanges();
  }

  closeToolbar(): void {
    this.showToolbar = false;
    this.editingAnnotation = null;
    this.annotationNote = '';
  }

  onAnnotationHover(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const annotationId = target.getAttribute('data-annotation-id');
    if (!annotationId) return;

    const annotation = this.annotations.find(a => a.id === annotationId);
    if (!annotation) return;

    const container = this.contentEl.nativeElement;
    const containerRect = container.getBoundingClientRect();
    const rect = target.getBoundingClientRect();

    this.tooltipAnnotation = annotation;
    this.tooltipX = rect.left - containerRect.left + rect.width / 2;
    this.tooltipY = rect.top - containerRect.top - 8;
    this.showTooltip = true;
  }

  onAnnotationLeave(): void {
    this.showTooltip = false;
    this.tooltipAnnotation = null;
  }

  onAnnotationClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const annotationId = target.getAttribute('data-annotation-id');
    if (!annotationId) return;

    event.stopPropagation();
    const annotation = this.annotations.find(a => a.id === annotationId);
    if (!annotation) return;

    this.showTooltip = false;

    const container = this.contentEl.nativeElement;
    const containerRect = container.getBoundingClientRect();
    const rect = target.getBoundingClientRect();

    this.editingAnnotation = annotation;
    this.editNote = annotation.note;
    this.editColor = annotation.color;
    this.selectedColor = annotation.color;
    this.annotationNote = annotation.note;
    this.toolbarX = rect.left - containerRect.left + rect.width / 2;
    this.toolbarY = rect.top - containerRect.top - 8;
    this.showToolbar = true;
  }

  saveEditAnnotation(): void {
    if (!this.editingAnnotation) return;
    this.annotationService.update(this.editingAnnotation.id, this.selectedColor, this.annotationNote.trim());
    this.closeToolbar();
  }

  deleteAnnotation(): void {
    if (!this.editingAnnotation) return;
    this.annotationService.delete(this.editingAnnotation.id);
    this.closeToolbar();
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('.annotation-toolbar')) return;
    if (target.closest('.annotated-text')) return;
    if (this.showToolbar) {
      this.closeToolbar();
    }
  }

  private renderAnnotations(): void {
    if (!this.contentEl || !this.article) return;
    const container = this.contentEl.nativeElement;
    const text = this.article.content;

    // Сортируем аннотации по начальной позиции
    const sorted = [...this.annotations].sort((a, b) => a.startOffset - b.startOffset);

    // Формируем HTML с аннотациями
    let html = '';
    let lastIndex = 0;

    for (const ann of sorted) {
      // Добавляем текст перед аннотацией
      if (ann.startOffset > lastIndex) {
        html += this.escapeHtml(text.substring(lastIndex, ann.startOffset));
      }
      // Добавляем аннотированный текст
      const annotatedText = this.escapeHtml(text.substring(ann.startOffset, ann.endOffset));
      html += `<span class="annotated-text" data-annotation-id="${ann.id}" style="border-bottom: 3px solid ${ann.color}; cursor: pointer; background-color: ${ann.color}20;">${annotatedText}</span>`;
      lastIndex = ann.endOffset;
    }

    // Добавляем оставшийся текст
    if (lastIndex < text.length) {
      html += this.escapeHtml(text.substring(lastIndex));
    }

    container.innerHTML = html;

    // Привязываем обработчики событий к аннотированным элементам
    const spans = container.querySelectorAll('.annotated-text');
    spans.forEach(span => {
      span.addEventListener('mouseenter', (e) => this.onAnnotationHover(e as MouseEvent));
      span.addEventListener('mouseleave', () => this.onAnnotationLeave());
      span.addEventListener('click', (e) => this.onAnnotationClick(e as MouseEvent));
    });
  }

  private getTextOffset(root: Node, node: Node, offset: number): number {
    let totalOffset = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
      if (current === node) {
        return totalOffset + offset;
      }
      totalOffset += (current.textContent?.length ?? 0);
      current = walker.nextNode();
    }
    return totalOffset + offset;
  }

  private hasOverlap(start: number, end: number): boolean {
    return this.annotations.some(
      a => start < a.endOffset && end > a.startOffset
    );
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
