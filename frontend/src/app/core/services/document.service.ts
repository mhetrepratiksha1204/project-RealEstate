import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AppDocument, DocumentTargets, Page, Query } from '../models';
import { downloadBlob } from '../../shared/helpers/download';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  constructor(private api: ApiService) {}

  list(query: Query): Observable<Page<AppDocument>> { return this.api.page('documents', query); }
  targets(): Observable<DocumentTargets> { return this.api.get('documents/targets'); }
  remove(id: string): Observable<void> { return this.api.delete(`documents/${id}`); }

  upload(file: File, fields: Record<string, string>): Observable<AppDocument> {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => value && form.append(key, value));
    form.append('file', file);
    return this.api.post('documents', form);
  }

  /** Fetched with the access token, then handed to the browser as a download. */
  download(item: AppDocument): Observable<void> {
    return this.api.file(`documents/${item.id}/file`).pipe(map((blob) => downloadBlob(blob, item.fileName)));
  }
}
