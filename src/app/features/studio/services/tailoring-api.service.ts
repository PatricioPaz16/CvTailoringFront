import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CvDocument } from '../models/cv.models';
import {
  AtsReport,
  ExtractedDocument,
  OfferKeyword,
  TailoringRequest,
  TailoringResponse,
} from '../models/tailoring.models';

@Injectable({ providedIn: 'root' })
export class TailoringApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  extract(file: File): Observable<ExtractedDocument> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<ExtractedDocument>(`${this.apiUrl}/documents/extract`, body);
  }

  tailor(request: TailoringRequest, apiKey: string): Observable<TailoringResponse> {
    return this.http.post<TailoringResponse>(`${this.apiUrl}/tailoring`, request, {
      headers: apiKey ? { 'x-ai-key': apiKey } : {},
    });
  }

  score(cv: CvDocument, keywords: OfferKeyword[]): Observable<AtsReport> {
    return this.http.post<AtsReport>(`${this.apiUrl}/tailoring/score`, { cv, keywords });
  }
}
